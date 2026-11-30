import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ktjnzjhypwwtpciikwnf.supabase.co';
const supabaseAnonKey = 'sb_publishable_7T7cwx413smVojHmlkzBkQ_JVfM7FvD';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function runTests() {
  console.log('================================================================');
  console.log('   SKILLNOVA — COMPREHENSIVE LEARNING CONTENT PERSISTENCE E2E   ');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function report(name, success, details = '') {
    if (success) {
      console.log(`[PASS] ${name}${details ? ` -> ${details}` : ''}`);
      passed++;
    } else {
      console.error(`[FAIL] ${name}${details ? ` -> ${details}` : ''}`);
      failed++;
    }
  }

  // Fetch real Course, Module, and Topic from Supabase for FK relations
  const { data: courses, error: cErr } = await supabase.from('courses').select('id, title').limit(1);
  if (cErr || !courses || courses.length === 0) {
    console.error('Fatal: Failed to fetch course from Supabase:', cErr);
    process.exit(1);
  }
  const courseId = courses[0].id;

  const { data: modules, error: mErr } = await supabase.from('modules').select('id, title').eq('course_id', courseId).limit(1);
  if (mErr || !modules || modules.length === 0) {
    console.error('Fatal: Failed to fetch module from Supabase:', mErr);
    process.exit(1);
  }
  const moduleId = modules[0].id;

  let topicId = null;
  const { data: topics, error: tErr } = await supabase.from('topics').select('id, title').eq('module_id', moduleId).limit(1);
  if (!tErr && topics && topics.length > 0) {
    topicId = topics[0].id;
  } else {
    // Insert a test topic if none exists
    const { data: newTopic, error: ntErr } = await supabase.from('topics').insert({
      course_id: courseId,
      module_id: moduleId,
      title: 'E2E Test Topic: Distributed Systems',
      description: 'Test topic created for FK validation',
      is_published: true,
      release_status: 'published'
    }).select().single();
    if (ntErr || !newTopic) {
      console.error('Fatal: Failed to create test topic:', ntErr);
      process.exit(1);
    }
    topicId = newTopic.id;
  }

  console.log(`Context: Course=${courseId}, Module=${moduleId}, Topic=${topicId}\n`);

  // --- SCENARIO 1: PPT Presentations CRUD ---
  let presId = null;
  try {
    const { data: pres, error: presErr } = await supabase.from('presentations').insert({
      course_id: courseId,
      module_id: moduleId,
      title: 'E2E Test PPT: System Architecture',
      description: 'Automated test slide deck for distributed computing',
      ppt_url: 'https://docs.google.com/presentation/d/test-system-arch/edit',
      total_slides: 25,
      is_published: true,
      release_status: 'released',
      uploaded_by: null
    }).select().single();

    if (presErr || !pres) {
      report('Scenario 1 - Create PPT in public.presentations', false, presErr?.message);
    } else {
      presId = pres.id;
      report('Scenario 1 - Create PPT in public.presentations', true, `ID: ${pres.id}, Slides: ${pres.total_slides}`);

      // Edit PPT
      const { data: updatedPres, error: uPresErr } = await supabase.from('presentations').update({
        title: 'E2E Test PPT: System Architecture (Updated)',
        total_slides: 30,
        updated_at: new Date().toISOString()
      }).eq('id', presId).select().single();

      if (uPresErr || !updatedPres) {
        report('Scenario 1 - Edit PPT updates same row without duplicating', false, uPresErr?.message);
      } else {
        const sameId = updatedPres.id === presId;
        const updatedSlides = updatedPres.total_slides === 30;
        report('Scenario 1 - Edit PPT updates same row without duplicating', sameId && updatedSlides, `Same ID=${sameId}, New Slides=${updatedPres.total_slides}`);
      }
    }
  } catch (err) {
    report('Scenario 1 - PPT Presentations', false, err.message);
  }

  // --- SCENARIO 2: Notes & Documents CRUD (public.learning_resources) ---
  let noteId = null;
  try {
    const { data: note, error: noteErr } = await supabase.from('learning_resources').insert({
      course_id: courseId,
      module_id: moduleId,
      topic_id: topicId,
      title: 'E2E Test Notes: Microservices Resilience Patterns',
      resource_type: 'notes',
      url: 'https://docs.google.com/document/d/test-notes-resilience/edit',
      is_external: true,
      file_size_bytes: 1048576,
      release_status: 'released',
      published_at: new Date().toISOString()
    }).select().single();

    if (noteErr || !note) {
      report('Scenario 2 - Create Notes in public.learning_resources with valid topic_id FK', false, noteErr?.message);
    } else {
      noteId = note.id;
      report('Scenario 2 - Create Notes in public.learning_resources with valid topic_id FK', true, `ID: ${note.id}, TopicFK: ${note.topic_id}`);

      // Edit Note
      const { data: updatedNote, error: uNoteErr } = await supabase.from('learning_resources').update({
        title: 'E2E Test Notes: Microservices Resilience Patterns (Rev 2)',
        resource_type: 'pdf',
        updated_at: new Date().toISOString()
      }).eq('id', noteId).select().single();

      if (uNoteErr || !updatedNote) {
        report('Scenario 2 - Edit Notes updates same row without duplicating', false, uNoteErr?.message);
      } else {
        const sameId = updatedNote.id === noteId;
        const newType = updatedNote.resource_type === 'pdf';
        report('Scenario 2 - Edit Notes updates same row without duplicating', sameId && newType, `Same ID=${sameId}, ResourceType=${updatedNote.resource_type}`);
      }
    }
  } catch (err) {
    report('Scenario 2 - Notes & Documents', false, err.message);
  }

  // --- SCENARIO 3: Interview Questions CRUD (Batch 5 Questions) ---
  let iqIds = [];
  try {
    const questionsToInsert = Array.from({ length: 5 }, (_, i) => ({
      course_id: courseId,
      module_id: moduleId,
      topic_id: topicId,
      question: `E2E Technical Interview Question #${i + 1}: Explain Raft Consensus`,
      model_answer: `Model Answer #${i + 1}: Raft decomposes consensus into leader election, log replication, and safety guarantees.`,
      role_category: 'Distributed Systems',
      is_published: true,
      release_status: 'released',
      key_talking_points: ['Leader election', 'Log matching invariant', 'Commit index']
    }));

    const { data: insertedIqs, error: iqErr } = await supabase.from('interview_questions').insert(questionsToInsert).select();
    if (iqErr || !insertedIqs || insertedIqs.length !== 5) {
      report('Scenario 3 - Batch create 5 interview questions in public.interview_questions', false, iqErr?.message);
    } else {
      iqIds = insertedIqs.map(q => q.id);
      report('Scenario 3 - Batch create 5 interview questions in public.interview_questions', true, `Created 5 rows: ${iqIds.join(', ')}`);

      // Edit one question
      const targetIqId = iqIds[0];
      const { data: updatedIq, error: uIqErr } = await supabase.from('interview_questions').update({
        question: 'E2E Technical Interview Question #1: Explain Raft Consensus vs Multi-Paxos (Updated)',
        role_category: 'Principal Architect'
      }).eq('id', targetIqId).select().single();

      if (uIqErr || !updatedIq) {
        report('Scenario 3 - Edit interview question updates exact database record', false, uIqErr?.message);
      } else {
        report('Scenario 3 - Edit interview question updates exact database record', updatedIq.id === targetIqId && updatedIq.role_category === 'Principal Architect', `Target ID=${targetIqId}`);
      }
    }
  } catch (err) {
    report('Scenario 3 - Interview Questions', false, err.message);
  }

  // --- SCENARIO 4: Flashcards CRUD (Batch 10 Cards + Single Delete) ---
  let fcIds = [];
  try {
    const flashcardsToInsert = Array.from({ length: 10 }, (_, i) => ({
      course_id: courseId,
      module_id: moduleId,
      topic_id: topicId,
      question: `E2E Flashcard #${i + 1}: CAP Theorem Tradeoffs`,
      answer: `Answer #${i + 1}: In the presence of a network partition (P), a distributed system must choose between Consistency (C) and Availability (A).`,
      difficulty: i % 3 === 0 ? 'hard' : i % 2 === 0 ? 'medium' : 'easy',
      is_published: true,
      release_status: 'released'
    }));

    const { data: insertedFcs, error: fcErr } = await supabase.from('flashcards').insert(flashcardsToInsert).select();
    if (fcErr || !insertedFcs || insertedFcs.length !== 10) {
      report('Scenario 4 - Create 10 flashcards in public.flashcards', false, fcErr?.message);
    } else {
      fcIds = insertedFcs.map(f => f.id);
      report('Scenario 4 - Create 10 flashcards in public.flashcards', true, `Created 10 distinct flashcard rows`);

      // Delete one flashcard
      const cardToDelete = fcIds[9];
      const { error: delErr } = await supabase.from('flashcards').delete().eq('id', cardToDelete);
      if (delErr) {
        report('Scenario 4 - Delete 1 flashcard leaving exactly 9 rows', false, delErr.message);
      } else {
        const { data: remainingFcs } = await supabase.from('flashcards').select('id').in('id', fcIds);
        const count = remainingFcs?.length || 0;
        report('Scenario 4 - Delete 1 flashcard leaving exactly 9 rows', count === 9, `Remaining count: ${count}`);
      }
    }
  } catch (err) {
    report('Scenario 4 - Flashcards', false, err.message);
  }

  // --- SCENARIO 5: Held / Locked Resource Filtering ---
  let heldNoteId = null;
  try {
    const { data: heldNote, error: hErr } = await supabase.from('learning_resources').insert({
      course_id: courseId,
      module_id: moduleId,
      topic_id: topicId,
      title: 'E2E Test: Confirmed HELD Study Guide',
      resource_type: 'notes',
      url: 'https://docs.google.com/document/d/held-guide/edit',
      release_status: 'held',
      published_at: null
    }).select().single();

    if (hErr || !heldNote) {
      report('Scenario 5 - Insert resource with release_status="held"', false, hErr?.message);
    } else {
      heldNoteId = heldNote.id;

      // Student simulation query: release_status = 'released' (or 'published')
      const { data: studentView } = await supabase.from('learning_resources').select('id, title, release_status').eq('id', heldNoteId).eq('release_status', 'released');
      const isHiddenFromReleased = !studentView || studentView.length === 0;

      // Admin simulation query: sees all records regardless of status
      const { data: adminView } = await supabase.from('learning_resources').select('id, title, release_status').eq('id', heldNoteId);
      const isVisibleToAdmin = adminView && adminView.length === 1 && adminView[0].release_status === 'held';

      report('Scenario 5 - Held resource is excluded from active student release queries but visible in admin queries', isHiddenFromReleased && isVisibleToAdmin, `Student query items=${studentView?.length || 0}, Admin status=${adminView?.[0]?.release_status}`);
    }
  } catch (err) {
    report('Scenario 5 - Held / Locked Resources', false, err.message);
  }

  // --- SCENARIO 6: Scheduled Release Automation & RPC Trigger ---
  let schedPresId = null;
  try {
    // Insert a presentation with scheduled_release_at in the past (to test auto-promotion)
    const pastTimestamp = new Date(Date.now() - 60000).toISOString();
    const { data: schedPres, error: sErr } = await supabase.from('presentations').insert({
      course_id: courseId,
      module_id: moduleId,
      title: 'E2E Test: Automated Scheduled Release PPT',
      ppt_url: 'https://docs.google.com/presentation/d/scheduled-deck/edit',
      total_slides: 15,
      is_published: false,
      release_status: 'scheduled',
      scheduled_release_at: pastTimestamp,
      uploaded_by: null
    }).select().single();

    if (sErr || !schedPres) {
      report('Scenario 6 - Insert scheduled presentation in the past', false, sErr?.message);
    } else {
      schedPresId = schedPres.id;

      // Call database process_scheduled_releases function
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('process_scheduled_releases');
      if (rpcErr) {
        report('Scenario 6 - Execute process_scheduled_releases() RPC', false, rpcErr.message);
      } else {
        // Verify that schedPres was promoted to 'released' / is_published = true
        const { data: promotedPres } = await supabase.from('presentations').select('id, release_status, is_published, released_at').eq('id', schedPresId).single();
        const isPromoted = (promotedPres?.release_status === 'released' || promotedPres?.release_status === 'published') && promotedPres?.is_published === true;
        report('Scenario 6 - Scheduled item promoted to "released" by automated process', isPromoted, `Status=${promotedPres?.release_status}, is_published=${promotedPres?.is_published}, released_at=${promotedPres?.released_at}`);
      }
    }
  } catch (err) {
    report('Scenario 6 - Scheduled Release Automation', false, err.message);
  }

  // --- SCENARIO 7: Student Synchronization Across All 4 Categories ---
  try {
    const [pRes, lrRes, iqRes, fcRes] = await Promise.all([
      supabase.from('presentations').select('id, title, release_status').eq('module_id', moduleId).eq('release_status', 'released'),
      supabase.from('learning_resources').select('id, title, release_status').eq('module_id', moduleId).eq('release_status', 'released'),
      supabase.from('interview_questions').select('id, question, release_status').eq('module_id', moduleId).eq('release_status', 'released'),
      supabase.from('flashcards').select('id, question, release_status').eq('module_id', moduleId).eq('release_status', 'released')
    ]);

    const allSucceeded = !pRes.error && !lrRes.error && !iqRes.error && !fcRes.error;
    const details = `PPTs=${pRes.data?.length || 0}, Notes=${lrRes.data?.length || 0}, Interviews=${iqRes.data?.length || 0}, Flashcards=${fcRes.data?.length || 0}`;
    report('Scenario 7 - Student queries retrieve published records across all 4 categories', allSucceeded, details);
  } catch (err) {
    report('Scenario 7 - Student Synchronization', false, err.message);
  }

  // --- SCENARIO 8: Persistence After Simulated Reload (Independent Client) ---
  try {
    const independentClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false }
    });

    const [testP, testN, testI, testF] = await Promise.all([
      presId ? independentClient.from('presentations').select('id, title').eq('id', presId).single() : { data: null },
      noteId ? independentClient.from('learning_resources').select('id, title').eq('id', noteId).single() : { data: null },
      iqIds.length > 0 ? independentClient.from('interview_questions').select('id').in('id', iqIds) : { data: [] },
      fcIds.length > 0 ? independentClient.from('flashcards').select('id').in('id', fcIds.slice(0, 9)) : { data: [] }
    ]);

    const pPersisted = Boolean(testP.data);
    const nPersisted = Boolean(testN.data);
    const iPersisted = testI.data && testI.data.length === 5;
    const fPersisted = testF.data && testF.data.length === 9;
    const allPersisted = pPersisted && nPersisted && iPersisted && fPersisted;

    report('Scenario 8 - Fresh independent client confirms 100% persistence in PostgreSQL', allPersisted, `PPT=${pPersisted}, Notes=${nPersisted}, IQs(5)=${iPersisted}, FCs(9)=${fPersisted}`);
  } catch (err) {
    report('Scenario 8 - Persistence Verification', false, err.message);
  }

  // Clean up test records
  console.log('\nCleaning up automated test records from Supabase...');
  if (presId) await supabase.from('presentations').delete().eq('id', presId);
  if (schedPresId) await supabase.from('presentations').delete().eq('id', schedPresId);
  if (noteId) await supabase.from('learning_resources').delete().eq('id', noteId);
  if (heldNoteId) await supabase.from('learning_resources').delete().eq('id', heldNoteId);
  if (iqIds.length > 0) await supabase.from('interview_questions').delete().in('id', iqIds);
  if (fcIds.length > 0) await supabase.from('flashcards').delete().in('id', fcIds);
  console.log('Cleanup complete.\n');

  console.log('================================================================');
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED (TOTAL: ${passed + failed})`);
  console.log('================================================================');

  if (failed > 0) process.exit(1);
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
