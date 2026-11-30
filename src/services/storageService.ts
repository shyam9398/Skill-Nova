import { supabase, isLiveSupabaseConfigured } from './supabaseClient';

export interface UploadResult {
  success: boolean;
  bucket?: string;
  path?: string;
  url?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  error?: string;
}

/**
 * Storage Service for permanent file persistence in Supabase Storage.
 * Handles learning documents (PPT, PDF, DOCX), Saturday Special files, course thumbnails, and user avatars.
 */
export const storageService = {
  /**
   * Generate a fresh signed URL on-demand for a permanently stored private storage object.
   * Never expires prematurely because DB stores (storage_bucket, storage_path) rather than the token URL.
   */
  async getSignedStorageUrl(
    bucket: string,
    storagePath: string,
    expiresInSeconds: number = 3600,
    downloadFileName?: string
  ): Promise<string> {
    if (!bucket || !storagePath) return '';
    if (!isLiveSupabaseConfigured) return '';

    const options = downloadFileName ? { download: downloadFileName } : undefined;
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, expiresInSeconds, options);

    if (error || !data?.signedUrl) {
      console.warn('[SkillNova Storage] createSignedUrl failed:', error?.message);
      return '';
    }
    return data.signedUrl;
  },

  /**
   * Permanently upload a Saturday Special file (PPT, PDF, Notes, DOC/DOCX, Video, Image)
   * to the dedicated 'saturday-special-materials' bucket.
   */
  async uploadSaturdaySpecialFile(file: File, sessionFolder: string = 'sessions'): Promise<UploadResult> {
    if (!isLiveSupabaseConfigured) {
      return {
        success: false,
        error: 'Supabase Storage is not configured. Connect Supabase to store files permanently.'
      };
    }

    try {
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_');
      const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const filePath = `${sessionFolder}/${uniqueSuffix}_${sanitizedName}`;

      const { data, error } = await supabase.storage
        .from('saturday-special-materials')
        .upload(filePath, file, {
          contentType: file.type || 'application/octet-stream',
          cacheControl: '31536000',
          upsert: false
        });

      if (error) {
        return { success: false, error: error.message };
      }

      const signedUrl = await this.getSignedStorageUrl('saturday-special-materials', data.path, 3600);

      return {
        success: true,
        bucket: 'saturday-special-materials',
        path: data.path,
        url: signedUrl,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size
      };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Storage upload failed' };
    }
  },

  /**
   * Delete a permanently stored object (used only when an authorized admin deletes a resource).
   */
  async deleteStorageObject(bucket: string, storagePath: string): Promise<void> {
    if (!isLiveSupabaseConfigured || !bucket || !storagePath) return;
    const { error } = await supabase.storage.from(bucket).remove([storagePath]);
    if (error) {
      console.warn('[SkillNova Storage] deleteStorageObject note:', error.message);
    }
  },

  /**
   * Upload a learning document or video to the private 'course-materials' bucket.
   */
  async uploadLearningResource(file: File, subFolder: string = 'materials'): Promise<UploadResult> {
    if (!isLiveSupabaseConfigured) {
      return {
        success: false,
        error: 'Supabase Storage is not configured. Cannot store persistent files.'
      };
    }

    try {
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_');
      const filePath = `${subFolder}/${Date.now()}_${sanitizedName}`;

      const { data, error } = await supabase.storage
        .from('course-materials')
        .upload(filePath, file, {
          contentType: file.type || 'application/octet-stream',
          cacheControl: '31536000',
          upsert: true
        });

      if (error) {
        console.warn('[SkillNova Storage] uploadLearningResource note:', error.message);
        return { success: false, error: error.message };
      }

      const url = await this.getSignedStorageUrl('course-materials', data.path, 3600);

      return {
        success: true,
        bucket: 'course-materials',
        path: data.path,
        url,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size
      };
    } catch (e: any) {
      console.warn('[SkillNova Storage] uploadLearningResource error:', e);
      return { success: false, error: e?.message || 'Storage upload error' };
    }
  },

  /**
   * Upload a course promotional thumbnail or roadmap image to the public 'course-roadmaps' bucket.
   */
  async uploadCourseThumbnail(file: File): Promise<UploadResult> {
    if (!isLiveSupabaseConfigured) {
      return {
        success: true,
        path: `local/thumbnails/${file.name}`,
        url: URL.createObjectURL(file)
      };
    }

    try {
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_');
      const filePath = `thumbnails/${Date.now()}_${sanitizedName}`;

      const { data, error } = await supabase.storage
        .from('course-roadmaps')
        .upload(filePath, file, {
          cacheControl: '86400',
          upsert: true
        });

      if (error) {
        console.warn('[SkillNova Storage] uploadCourseThumbnail note:', error.message);
        return { success: false, error: error.message };
      }

      const { data: publicData } = supabase.storage
        .from('course-roadmaps')
        .getPublicUrl(data.path);

      return {
        success: true,
        path: data.path,
        url: publicData.publicUrl
      };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Upload failed' };
    }
  },

  /**
   * Upload a user avatar image to the public 'user-avatars' bucket.
   */
  async uploadUserAvatar(file: File, userId: string): Promise<UploadResult> {
    if (!isLiveSupabaseConfigured) {
      return {
        success: true,
        path: `local/avatars/${userId}`,
        url: URL.createObjectURL(file)
      };
    }

    try {
      const ext = file.name.split('.').pop() || 'png';
      const filePath = `${userId}.${ext}`;

      const { data, error } = await supabase.storage
        .from('user-avatars')
        .upload(filePath, file, {
          cacheControl: '86400',
          upsert: true
        });

      if (error) {
        return { success: false, error: error.message };
      }

      const { data: publicData } = supabase.storage
        .from('user-avatars')
        .getPublicUrl(data.path);

      return {
        success: true,
        path: data.path,
        url: publicData.publicUrl
      };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Upload failed' };
    }
  },

  /**
   * Upload a student or institutional project showcase image to the 'project-showcase' bucket.
   */
  async uploadProjectImage(file: File): Promise<UploadResult> {
    if (!isLiveSupabaseConfigured) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve({
            success: true,
            path: `local/projects/${Date.now()}_${file.name}`,
            url: reader.result as string
          });
        };
        reader.onerror = () => {
          resolve({
            success: true,
            path: `local/projects/${Date.now()}_${file.name}`,
            url: URL.createObjectURL(file)
          });
        };
        reader.readAsDataURL(file);
      });
    }

    try {
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_');
      const filePath = `projects/${Date.now()}_${sanitizedName}`;

      // Try project-showcase bucket first
      let { data, error } = await supabase.storage
        .from('project-showcase')
        .upload(filePath, file, {
          cacheControl: '86400',
          upsert: true
        });

      // If project-showcase bucket doesn't exist, fallback to course-roadmaps bucket
      if (error && error.message?.toLowerCase().includes('bucket not found')) {
        console.info('[SkillNova Storage] Falling back to course-roadmaps bucket...');
        const fallbackRes = await supabase.storage
          .from('course-roadmaps')
          .upload(filePath, file, { cacheControl: '86400', upsert: true });
        data = fallbackRes.data;
        error = fallbackRes.error;
      }

      if (error) {
        console.warn('[SkillNova Storage] uploadProjectImage note:', error.message);
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve({
              success: true,
              path: filePath,
              url: reader.result as string
            });
          };
          reader.readAsDataURL(file);
        });
      }

      const bucketUsed = data?.path && !data.path.startsWith('course-roadmaps') ? 'project-showcase' : 'course-roadmaps';
      const { data: publicData } = supabase.storage
        .from(bucketUsed)
        .getPublicUrl(data?.path || filePath);

      return {
        success: true,
        path: data?.path || filePath,
        url: publicData.publicUrl
      };
    } catch (e: any) {
      console.warn('[SkillNova Storage] uploadProjectImage error:', e);
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve({
            success: true,
            path: file.name,
            url: reader.result as string
          });
        };
        reader.readAsDataURL(file);
      });
    }
  }
};
