import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ktjnzjhypwwtpciikwnf.supabase.co';
const supabaseAnonKey = 'sb_publishable_7T7cwx413smVojHmlkzBkQ_JVfM7FvD';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function runUnifiedVerification() {
  console.log('========================================================================');
  console.log('   SKILLNOVA — VERIFY UNIFIED LEARNING_RESOURCES PERSISTENCE (12 CHECKS) ');
  console.log('========================================================================\n');

  let passed = 0;
  let failed = 0;

  function report(num, name, success, details = '') {
    if (success) {
      console.log(`[PASS] Check ${num}: ${name}${details ? ` -> ${details}` : ''}`);
      passed++;
    } else {
      console.error(`[FAIL] Check ${num}: ${name}${details ? ` -> ${details}` : ''}`);
      failed++;
    }
  }

  // 1. Fetch valid Course, Module, and 2 distinct Topics for Scoping tests
  const { data: courses } = await supabase.from('courses').select('id, title').limit(1);
  if (!courses || courses.length === 0) {
    console.error('Fatal: No course found in Supabase');
    process.exit(1);
  }
  const courseId = courses[0].id;

  const { data: modules } = await supabase.from('modules').select('id, title').eq('course_id', courseId).limit(1);
  if (!modules || modules.length === 0) {
    console.error('Fatal: No module found in Supabase');
    process.exit(1);
  }
  const moduleId = modules[0].id;

  // Ensure 2 distinct topics exist for Topic Scoping Check (Check 12)
  let topicAId = null;
  let topicBId = null;

  const { data: existingTopics } = await supabase.from('topics').select('id, title').eq('module_id', moduleId).limit(2);
  if (existingTopics && existingTopics.length >= 2) {
    topicAId = existingTopics[0].id;
    topicBId = existingTopics[1].id;
  } else {
    const { data: tA } = await supabase.from('topics').insert({
      course_id: courseId,
      module_id: moduleId,
      title: 'Topic A - Test Algorithms',
      description: 'Scope test topic A',
      is_published: true,
      release_status: 'published'
    }).select().single();
    topicAId = tA.id;

    const { data: tB } = await supabase.from('topics').insert({
      course_id: courseId,
      module_id: moduleId,
      title: 'Topic B - Test Cloud Infra',
      description: 'Scope test topic B',
      is_published: true,
      release_status: 'published'
    }).select().single();
    topicBId = tB.id;
  }

  console.log(`Test Context:`);
  console.log(`Course:  ${courseId}`);
  console.log(`Module:  ${moduleId}`);
  console.log(`Topic A: ${topicAId}`);
  console.log(`Topic B: ${topicBId}\n`);

  const createdIds = [];

  try {
    // -------------------------------------------------------------
    // CHECK 1: Admin creates PPT resource in public.learning_resources
    // -------------------------------------------------------------
    const { data: pptRes, error: pptErr } = await supabase.from('learning_resources').insert({
      course_id: courseId,
      module_id: moduleId,
      topic_id: topicAId,
      title: 'Test PPT: System Design Architecture',
      resource_type: 'presentation',
      url: 'https://docs.google.com/presentation/d/test-architecture-101/preview',
      is_external: true,
      release_status: 'released',
      published_at: new Date().toISOString(),
      released_at: new Date().toISOString()
    }).select().single();

    if (pptErr || !pptRes) {
      report(1, 'Admin creates PPT resource in learning_resources', false, pptErr?.message);
    } else {
      createdIds.push(pptRes.id);
      const ok = pptRes.resource_type === 'presentation' && pptRes.title.includes('System Design');
      report(1, 'Admin creates PPT resource in learning_resources', ok, `ID: ${pptRes.id}, resource_type: ${pptRes.resource_type}`);
    }

    // -------------------------------------------------------------
    // CHECK 2: Admin creates Notes resource in public.learning_resources
    // -------------------------------------------------------------
    const { data: notesRes, error: notesErr } = await supabase.from('learning_resources').insert({
      course_id: courseId,
      module_id: moduleId,
      topic_id: topicAId,
      title: 'Test Notes: Microservices Cheat Sheet',
      resource_type: 'notes',
      url: 'https://docs.google.com/document/d/test-notes-doc-123/edit',
      is_external: true,
      file_size_bytes: 40960,
      release_status: 'released',
      published_at: new Date().toISOString(),
      released_at: new Date().toISOString()
    }).select().single();

    if (notesErr || !notesRes) {
      report(2, 'Admin creates Notes resource in learning_resources', false, notesErr?.message);
    } else {
      createdIds.push(notesRes.id);
      const ok = notesRes.resource_type === 'notes' && notesRes.topic_id === topicAId;
      report(2, 'Admin creates Notes resource in learning_resources', ok, `ID: ${notesRes.id}, resource_type: ${notesRes.resource_type}`);
    }

    // -------------------------------------------------------------
    // CHECK 3: Admin adds Interview Question in public.learning_resources
    // -------------------------------------------------------------
    const iqPayload = {
      type: 'interview_qa',
      version: 1,
      title: 'Microservices Interview Drill',
      questions: [
        { id: '1', question: 'Explain the Saga Pattern in distributed transactions.', answer: 'Saga manages transactions across microservices through choreography or orchestration.', roleCategory: 'System Architect' }
      ]
    };
    const iqDataUri = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(iqPayload))}`;

    const { data: iqRes, error: iqErr } = await supabase.from('learning_resources').insert({
      course_id: courseId,
      module_id: moduleId,
      topic_id: topicAId,
      title: '[Interview Q&A] Distributed Transactions',
      resource_type: 'document',
      url: iqDataUri,
      is_external: false,
      release_status: 'released',
      published_at: new Date().toISOString(),
      released_at: new Date().toISOString()
    }).select().single();

    if (iqErr || !iqRes) {
      report(3, 'Admin adds Interview Question in learning_resources', false, iqErr?.message);
    } else {
      createdIds.push(iqRes.id);
      const ok = iqRes.resource_type === 'document' && iqRes.title.startsWith('[Interview Q&A]');
      report(3, 'Admin adds Interview Question in learning_resources', ok, `ID: ${iqRes.id}, resource_type: ${iqRes.resource_type}`);
    }

    // -------------------------------------------------------------
    // CHECK 4: Admin creates Flashcards in public.learning_resources
    // -------------------------------------------------------------
    const fcPayload = {
      type: 'flashcards',
      version: 1,
      title: 'Core Architecture Deck',
      cards: [
        { id: '1', question: 'What is CAP Theorem?', answer: 'Consistency, Availability, and Partition Tolerance theorem.', difficulty: 'medium' },
        { id: '2', question: 'What is Eventual Consistency?', answer: 'A consistency model where all replicas eventually converge.', difficulty: 'easy' }
      ]
    };
    const fcDataUri = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(fcPayload))}`;

    const { data: fcRes, error: fcErr } = await supabase.from('learning_resources').insert({
      course_id: courseId,
      module_id: moduleId,
      topic_id: topicAId,
      title: '[Flashcards] Core Architecture Deck',
      resource_type: 'document',
      url: fcDataUri,
      is_external: false,
      release_status: 'released',
      published_at: new Date().toISOString(),
      released_at: new Date().toISOString()
    }).select().single();

    if (fcErr || !fcRes) {
      report(4, 'Admin creates Flashcards in learning_resources with persistent JSON', false, fcErr?.message);
    } else {
      createdIds.push(fcRes.id);
      const ok = fcRes.resource_type === 'document' && fcRes.title.startsWith('[Flashcards]');
      report(4, 'Admin creates Flashcards in learning_resources with persistent JSON', ok, `ID: ${fcRes.id}, resource_type: ${fcRes.resource_type}`);
    }

    // -------------------------------------------------------------
    // CHECK 5: Refresh / re-fetch & retrieve all 4 resources
    // -------------------------------------------------------------
    const { data: fetchedResources, error: fErr } = await supabase
      .from('learning_resources')
      .select('*')
      .in('id', createdIds);

    if (fErr || !fetchedResources) {
      report(5, 'Refresh & retrieve all 4 types from Supabase', false, fErr?.message);
    } else {
      const foundTypes = new Set(fetchedResources.map(r => r.resource_type));
      const hasPresentation = foundTypes.has('presentation');
      const hasNotes = foundTypes.has('notes');
      const hasDocument = foundTypes.has('document');
      const countMatch = fetchedResources.length === 4;
      report(5, 'Refresh & retrieve all 4 types from Supabase', countMatch && hasPresentation && hasNotes && hasDocument, `Retrieved ${fetchedResources.length}/4 rows`);
    }

    // -------------------------------------------------------------
    // CHECK 6: Change to Draft -> status saved, not visible to students, persists
    // -------------------------------------------------------------
    const { data: draftRes, error: dErr } = await supabase
      .from('learning_resources')
      .update({
        release_status: 'draft',
        scheduled_release_at: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', fcRes.id)
      .select()
      .single();

    if (dErr || !draftRes) {
      report(6, 'Change status to Draft and verify persistence', false, dErr?.message);
    } else {
      const isDraft = draftRes.release_status === 'draft' && draftRes.scheduled_release_at === null;
      report(6, 'Change status to Draft and verify persistence', isDraft, `Status: ${draftRes.release_status}, ScheduledAt: ${draftRes.scheduled_release_at}`);
    }

    // -------------------------------------------------------------
    // CHECK 7: Schedule Release -> scheduled_release_at saved, persists
    // -------------------------------------------------------------
    const futureDate = new Date(Date.now() + 86400000 * 3).toISOString(); // 3 days in future
    const { data: schedRes, error: sErr } = await supabase
      .from('learning_resources')
      .update({
        release_status: 'scheduled',
        scheduled_release_at: futureDate,
        updated_at: new Date().toISOString()
      })
      .eq('id', fcRes.id)
      .select()
      .single();

    if (sErr || !schedRes) {
      report(7, 'Schedule release with future IST date and verify persistence', false, sErr?.message);
    } else {
      const isSched = schedRes.release_status === 'scheduled' && new Date(schedRes.scheduled_release_at).getTime() === new Date(futureDate).getTime();
      report(7, 'Schedule release with future IST date and verify persistence', isSched, `Status: ${schedRes.release_status}, ScheduledAt: ${schedRes.scheduled_release_at}`);
    }

    // -------------------------------------------------------------
    // CHECK 8: Release Immediately -> visible to students
    // -------------------------------------------------------------
    const nowIso = new Date().toISOString();
    const { data: relRes, error: rErr } = await supabase
      .from('learning_resources')
      .update({
        release_status: 'released',
        scheduled_release_at: null,
        released_at: nowIso,
        published_at: nowIso,
        updated_at: nowIso
      })
      .eq('id', fcRes.id)
      .select()
      .single();

    if (rErr || !relRes) {
      report(8, 'Release Immediately and verify active status', false, rErr?.message);
    } else {
      const isReleased = relRes.release_status === 'released' && relRes.released_at !== null;
      report(8, 'Release Immediately and verify active status', isReleased, `Status: ${relRes.release_status}, ReleasedAt: ${relRes.released_at}`);
    }

    // -------------------------------------------------------------
    // CHECK 9: On Hold -> hidden from students, persists
    // -------------------------------------------------------------
    const { data: holdRes, error: hErr } = await supabase
      .from('learning_resources')
      .update({
        release_status: 'on_hold',
        scheduled_release_at: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', fcRes.id)
      .select()
      .single();

    if (hErr || !holdRes) {
      report(9, 'Put On Hold and verify hidden status', false, hErr?.message);
    } else {
      const isHeld = holdRes.release_status === 'on_hold';
      report(9, 'Put On Hold and verify hidden status', isHeld, `Status: ${holdRes.release_status}`);
    }

    // -------------------------------------------------------------
    // CHECK 10: Edit resource -> updates existing row (no duplicates)
    // -------------------------------------------------------------
    const updatedTitle = 'Test Notes: Microservices Cheat Sheet (Edition 2)';
    const { data: editRes, error: eErr } = await supabase
      .from('learning_resources')
      .update({
        title: updatedTitle,
        updated_at: new Date().toISOString()
      })
      .eq('id', notesRes.id)
      .select()
      .single();

    if (eErr || !editRes) {
      report(10, 'Edit resource updates existing row without duplicate creation', false, eErr?.message);
    } else {
      // Count rows with this ID
      const { count } = await supabase
        .from('learning_resources')
        .select('*', { count: 'exact', head: true })
        .eq('id', notesRes.id);

      const isSameRow = editRes.id === notesRes.id && editRes.title === updatedTitle && count === 1;
      report(10, 'Edit resource updates existing row without duplicate creation', isSameRow, `ID: ${editRes.id}, Updated Title: ${editRes.title}, Row count: ${count}`);
    }

    // -------------------------------------------------------------
    // CHECK 11: Delete resource -> removes record permanently
    // -------------------------------------------------------------
    const { error: delErr } = await supabase
      .from('learning_resources')
      .delete()
      .eq('id', pptRes.id);

    if (delErr) {
      report(11, 'Delete resource removes record permanently from Supabase', false, delErr.message);
    } else {
      const { data: afterDel } = await supabase
        .from('learning_resources')
        .select('id')
        .eq('id', pptRes.id);

      const isDeleted = !afterDel || afterDel.length === 0;
      report(11, 'Delete resource removes record permanently from Supabase', isDeleted, `ID ${pptRes.id} successfully removed`);
    }

    // -------------------------------------------------------------
    // CHECK 12: Topic Scoping -> resource under Topic A never appears under Topic B
    // -------------------------------------------------------------
    const { data: topicAResources } = await supabase
      .from('learning_resources')
      .select('id, title, topic_id')
      .eq('topic_id', topicAId);

    const { data: topicBResources } = await supabase
      .from('learning_resources')
      .select('id, title, topic_id')
      .eq('topic_id', topicBId);

    const notesInTopicA = topicAResources?.some(r => r.id === notesRes.id);
    const notesInTopicB = topicBResources?.some(r => r.id === notesRes.id);

    const scopingValid = notesInTopicA && !notesInTopicB;
    report(12, 'Topic scoping check: Topic A resources never leak into Topic B', scopingValid, `In Topic A: ${notesInTopicA}, In Topic B: ${notesInTopicB}`);

  } catch (err) {
    console.error('Unhandled test exception:', err);
  } finally {
    // Cleanup remaining test resources
    const toClean = createdIds.filter(id => id);
    if (toClean.length > 0) {
      await supabase.from('learning_resources').delete().in('id', toClean);
    }
  }

  console.log('\n========================================================================');
  console.log(`TEST SUMMARY: ${passed} / ${passed + failed} CHECKS PASSED (${failed} FAILED)`);
  console.log('========================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runUnifiedVerification();
