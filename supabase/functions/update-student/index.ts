import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const jsonResponse = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
        },
    });

Deno.serve(async (req: Request) => {
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    if (req.method !== "POST") {
        return jsonResponse(
            { success: false, message: "Method not allowed" },
            405,
        );
    }

    const supabaseUrl =
        Deno.env.get("SUPABASE_URL") ??
        Deno.env.get("SUPABASE_PROJECT_URL");

    const serviceRoleKey =
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
        Deno.env.get("SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
        return jsonResponse(
            {
                success: false,
                message: "Server configuration is missing",
            },
            500,
        );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    });

    try {
        // 1. Verify logged-in caller
        const authHeader = req.headers.get("Authorization");

        if (!authHeader?.startsWith("Bearer ")) {
            return jsonResponse(
                {
                    success: false,
                    message: "Authorization token is required",
                },
                401,
            );
        }

        const token = authHeader.slice("Bearer ".length);

        const { data: authData, error: authError } =
            await supabase.auth.getUser(token);

        if (authError || !authData.user) {
            return jsonResponse(
                {
                    success: false,
                    message: "Invalid or expired login session",
                },
                401,
            );
        }

        const callerId = authData.user.id;

        // 2. Verify Admin role
        const { data: callerRoles, error: roleError } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", callerId);

        if (roleError) {
            throw roleError;
        }

        const isAdmin = callerRoles?.some((r) => r.role === "admin");

        if (!isAdmin) {
            return jsonResponse(
                {
                    success: false,
                    message: "Only Admin users can update student credentials",
                },
                403,
            );
        }

        // 3. Parse and validate request payload
        const body = await req.json();

        const studentUserId = String(body.student_user_id ?? "").trim();
        const fullName = String(body.full_name ?? "").trim();
        const username = String(body.username ?? "").trim();
        const phoneNumber =
            body.phone_number !== undefined
                ? String(body.phone_number ?? "").trim()
                : undefined;
        const college =
            body.college !== undefined
                ? String(body.college ?? "").trim()
                : undefined;
        const branch =
            body.branch !== undefined
                ? String(body.branch ?? "").trim()
                : undefined;
        const yearOfStudy =
            body.year_of_study !== undefined
                ? String(body.year_of_study ?? "").trim()
                : undefined;
        const newPassword =
            typeof body.new_password === "string" ? body.new_password : "";
        const confirmPassword =
            typeof body.confirm_password === "string"
                ? body.confirm_password
                : undefined;

        if (!studentUserId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studentUserId)) {
            return jsonResponse(
                { success: false, message: "Valid student_user_id UUID is required" },
                400,
            );
        }

        if (!fullName) {
            return jsonResponse(
                { success: false, message: "Full name is required" },
                400,
            );
        }

        if (!username || !/^[a-zA-Z0-9._-]{3,50}$/.test(username)) {
            return jsonResponse(
                {
                    success: false,
                    message:
                        "Username must be 3-50 characters and contain only letters, numbers, dots, underscores, or hyphens",
                },
                400,
            );
        }

        if (!newPassword && confirmPassword && confirmPassword.length > 0) {
            return jsonResponse(
                {
                    success: false,
                    message: "Please enter a new password before confirming",
                },
                400,
            );
        }

        if (newPassword.length > 0) {
            if (newPassword.length < 8) {
                return jsonResponse(
                    {
                        success: false,
                        message: "New password must contain at least 8 characters",
                    },
                    400,
                );
            }

            if (
                confirmPassword === undefined ||
                newPassword !== confirmPassword
            ) {
                return jsonResponse(
                    {
                        success: false,
                        message: "Password confirmation does not match",
                    },
                    400,
                );
            }
        }

        // 4. Ensure target user exists and is a student
        const { data: existingProfile, error: profileLookupErr } = await supabase
            .from("profiles")
            .select("id, email, username, full_name, phone_number")
            .eq("id", studentUserId)
            .maybeSingle();

        if (profileLookupErr) {
            throw profileLookupErr;
        }

        if (!existingProfile) {
            return jsonResponse(
                { success: false, message: "Student record not found" },
                404,
            );
        }

        const { data: targetRoles, error: targetRoleErr } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", studentUserId);

        if (targetRoleErr) {
            throw targetRoleErr;
        }

        const isTargetStudent = targetRoles?.some((r) => r.role === "student");
        if (!isTargetStudent) {
            return jsonResponse(
                {
                    success: false,
                    message: "Target account is not a student record",
                },
                404,
            );
        }

        // 5. Enforce username uniqueness (case-insensitive collision check against other users)
        const { data: duplicateUsernames, error: dupUserErr } = await supabase
            .from("profiles")
            .select("id, username")
            .ilike("username", username)
            .neq("id", studentUserId)
            .limit(1);

        if (dupUserErr) {
            throw dupUserErr;
        }

        if (duplicateUsernames && duplicateUsernames.length > 0) {
            return jsonResponse(
                {
                    success: false,
                    message: `Username "${username}" is already taken by another student.`,
                },
                409,
            );
        }

        // Synchronize synthetic @student.skillnova.edu email when username changes
        const currentEmail = String(existingProfile.email || "");
        const usesSyntheticEmail = currentEmail
            .toLowerCase()
            .endsWith("@student.skillnova.edu");
        const nextEmail = usesSyntheticEmail
            ? `${username.toLowerCase()}@student.skillnova.edu`
            : currentEmail;

        if (usesSyntheticEmail && nextEmail !== currentEmail.toLowerCase()) {
            const { data: dupEmails, error: dupEmailErr } = await supabase
                .from("profiles")
                .select("id")
                .ilike("email", nextEmail)
                .neq("id", studentUserId)
                .limit(1);

            if (dupEmailErr) {
                throw dupEmailErr;
            }

            if (dupEmails && dupEmails.length > 0) {
                return jsonResponse(
                    {
                        success: false,
                        message: `Username "${username}" conflicts with an existing student account.`,
                    },
                    409,
                );
            }
        }

        // 6. Update Supabase Auth user securely via Admin API
        const { data: existingAuthData, error: getAuthError } =
            await supabase.auth.admin.getUserById(studentUserId);

        if (getAuthError || !existingAuthData?.user) {
            return jsonResponse(
                {
                    success: false,
                    message: "Student authentication record not found",
                },
                404,
            );
        }

        const existingMeta = existingAuthData.user.user_metadata || {};
        const authUpdatePayload: {
            email?: string;
            email_confirm?: boolean;
            password?: string;
            user_metadata: Record<string, unknown>;
        } = {
            user_metadata: {
                ...existingMeta,
                full_name: fullName,
                username,
                ...(phoneNumber !== undefined
                    ? { phone_number: phoneNumber || null }
                    : {}),
            },
        };

        if (nextEmail && nextEmail !== currentEmail) {
            authUpdatePayload.email = nextEmail;
            authUpdatePayload.email_confirm = true;
        }

        if (newPassword.length > 0) {
            authUpdatePayload.password = newPassword;
        }

        const { error: authUpdateError } =
            await supabase.auth.admin.updateUserById(
                studentUserId,
                authUpdatePayload,
            );

        if (authUpdateError) {
            return jsonResponse(
                {
                    success: false,
                    message: authUpdateError.message,
                },
                400,
            );
        }

        // 7. Update profiles table
        const profileUpdate: Record<string, unknown> = {
            full_name: fullName,
            username,
            email: nextEmail,
            updated_at: new Date().toISOString(),
        };
        if (phoneNumber !== undefined) {
            profileUpdate.phone_number = phoneNumber || null;
        }

        const { error: profileUpdateError } = await supabase
            .from("profiles")
            .update(profileUpdate)
            .eq("id", studentUserId);

        if (profileUpdateError) {
            throw profileUpdateError;
        }

        // 8. Update students academic record
        const { data: existingStudentRow } = await supabase
            .from("students")
            .select("college, branch, year_of_study")
            .eq("user_id", studentUserId)
            .maybeSingle();

        const studentUpdate = {
            user_id: studentUserId,
            college:
                college !== undefined
                    ? college || "SkillNova Institute"
                    : existingStudentRow?.college || "SkillNova Institute",
            branch:
                branch !== undefined
                    ? branch || "Computer Science"
                    : existingStudentRow?.branch || "Computer Science",
            year_of_study:
                yearOfStudy !== undefined
                    ? yearOfStudy || "Year 1"
                    : existingStudentRow?.year_of_study || "Year 1",
        };

        const { error: studentUpdateError } = await supabase
            .from("students")
            .upsert(studentUpdate, { onConflict: "user_id" });

        if (studentUpdateError) {
            throw studentUpdateError;
        }

        // 9. Return updated user metadata (NEVER include password)
        return jsonResponse(
            {
                success: true,
                message:
                    newPassword.length > 0
                        ? "Student profile, credentials, and password updated successfully"
                        : "Student profile updated successfully",
                password_updated: newPassword.length > 0,
                user: {
                    id: studentUserId,
                    username,
                    email: nextEmail,
                    full_name: fullName,
                    phone_number:
                        phoneNumber !== undefined
                            ? phoneNumber
                            : existingProfile.phone_number || "",
                    college: studentUpdate.college,
                    branch: studentUpdate.branch,
                    year_of_study: studentUpdate.year_of_study,
                },
            },
            200,
        );
    } catch (error) {
        console.error("Update student error:", error);
        return jsonResponse(
            {
                success: false,
                message:
                    error instanceof Error
                        ? error.message
                        : "Failed to update student",
            },
            500,
        );
    }
});
