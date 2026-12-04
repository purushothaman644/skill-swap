import 'dotenv/config';
import { supabaseAdmin } from '../src/config/supabase.js';

const SKILLS_SEED = [
  { name: 'Python', slug: 'python', category: 'Programming & Development', description: 'Python programming for scripting, automation, backend APIs, and data analysis.' },
  { name: 'JavaScript', slug: 'javascript', category: 'Programming & Development', description: 'Modern ES6+ JavaScript for interactive web applications.' },
  { name: 'TypeScript', slug: 'typescript', category: 'Programming & Development', description: 'Strongly typed JavaScript for scalable frontend and backend codebases.' },
  { name: 'React', slug: 'react', category: 'Programming & Development', description: 'Component-driven UI engineering with React hooks, state, and routing.' },
  { name: 'Node.js', slug: 'nodejs', category: 'Programming & Development', description: 'Server-side JavaScript with Express, REST APIs, and real-time sockets.' },
  { name: 'SQL & Databases', slug: 'sql-databases', category: 'Programming & Development', description: 'Relational database design, PostgreSQL queries, indexing, and normalization.' },
  { name: 'Data Structures & Algorithms', slug: 'dsa', category: 'Programming & Development', description: 'Problem solving, algorithmic complexity, and coding interview preparation.' },
  { name: 'Java', slug: 'java', category: 'Programming & Development', description: 'Object-oriented Java programming and Spring backend fundamentals.' },
  { name: 'UI/UX', slug: 'ui-ux', category: 'Design & Creative', description: 'User research, wireframing, design systems, and usability testing.' },
  { name: 'Figma', slug: 'figma', category: 'Design & Creative', description: 'Collaborative interface design, prototyping, and component libraries.' },
  { name: 'Graphic Design', slug: 'graphic-design', category: 'Design & Creative', description: 'Visual hierarchy, typography, branding, and digital illustration.' },
  { name: 'Video Editing', slug: 'video-editing', category: 'Design & Creative', description: 'Storytelling, color grading, and motion cuts for video projects.' },
  { name: 'Photography', slug: 'photography', category: 'Design & Creative', description: 'Composition, lighting, and photo post-processing.' },
  { name: 'Data Analytics', slug: 'data-analytics', category: 'Business & Productivity', description: 'Exploratory analysis, KPIs, and visual storytelling with data.' },
  { name: 'MS Excel', slug: 'ms-excel', category: 'Business & Productivity', description: 'Pivot tables, financial modeling, lookup formulas, and dashboards.' },
  { name: 'Digital Marketing', slug: 'digital-marketing', category: 'Business & Productivity', description: 'SEO, content strategy, social growth, and campaign analytics.' },
  { name: 'PowerPoint', slug: 'powerpoint', category: 'Business & Productivity', description: 'Executive pitch decks and clear slide storytelling.' },
  { name: 'AWS', slug: 'aws', category: 'Cloud & DevOps', description: 'Cloud architecture, EC2, S3, IAM, and serverless deployments.' },
  { name: 'Docker & Kubernetes', slug: 'docker-kubernetes', category: 'Cloud & DevOps', description: 'Containerization and orchestration for modern applications.' },
  { name: 'Git & GitHub', slug: 'git-github', category: 'Cloud & DevOps', description: 'Version control, branching workflows, pull requests, and CI.' },
  { name: 'Linux', slug: 'linux', category: 'Cloud & DevOps', description: 'Shell scripting, process management, and server administration.' },
  { name: 'DevOps', slug: 'devops', category: 'Cloud & DevOps', description: 'CI/CD pipelines, monitoring, and automated infrastructure.' },
  { name: 'Public Speaking', slug: 'public-speaking', category: 'Communication & Languages', description: 'Confident presentations, stage presence, and persuasive delivery.' },
  { name: 'Technical Writing', slug: 'technical-writing', category: 'Communication & Languages', description: 'Clear documentation, API guides, and engineering blogs.' },
  { name: 'English Speaking', slug: 'english-speaking', category: 'Communication & Languages', description: 'Fluency, pronunciation, and professional academic conversation.' },
  { name: 'Communication', slug: 'communication', category: 'Communication & Languages', description: 'Active listening, teamwork, and structured interpersonal communication.' },
];

const DEMO_STUDENTS = [
  {
    email: 'aarav.sharma@skillswap.edu',
    name: 'Aarav Sharma',
    college: 'National Institute of Technology',
    department: 'Computer Science',
    bio: 'CS junior building Python automation and FastAPI backends. Looking to master UI/UX workflows and Figma prototyping.',
    teach: [
      { slug: 'python', proficiency: 'advanced' },
      { slug: 'dsa', proficiency: 'advanced' },
      { slug: 'sql-databases', proficiency: 'intermediate' },
    ],
    learn: [
      { slug: 'ui-ux', proficiency: 'beginner' },
      { slug: 'figma', proficiency: 'beginner' },
      { slug: 'react', proficiency: 'intermediate' },
    ],
  },
  {
    email: 'maya.nair@skillswap.edu',
    name: 'Maya Nair',
    college: 'School of Design & Arts',
    department: 'Interaction Design',
    bio: 'Product design senior passionate about accessible design systems in Figma. Excited to swap design critiques for Python fundamentals.',
    teach: [
      { slug: 'ui-ux', proficiency: 'advanced' },
      { slug: 'figma', proficiency: 'advanced' },
      { slug: 'graphic-design', proficiency: 'intermediate' },
    ],
    learn: [
      { slug: 'python', proficiency: 'beginner' },
      { slug: 'javascript', proficiency: 'beginner' },
      { slug: 'react', proficiency: 'beginner' },
    ],
  },
  {
    email: 'rohan.verma@skillswap.edu',
    name: 'Rohan Verma',
    college: 'Institute of Engineering & Tech',
    department: 'Information Technology',
    bio: 'Full-stack React + Node.js developer exploring cloud deployments with AWS and Docker.',
    teach: [
      { slug: 'react', proficiency: 'advanced' },
      { slug: 'typescript', proficiency: 'intermediate' },
      { slug: 'nodejs', proficiency: 'advanced' },
    ],
    learn: [
      { slug: 'aws', proficiency: 'beginner' },
      { slug: 'docker-kubernetes', proficiency: 'beginner' },
      { slug: 'public-speaking', proficiency: 'intermediate' },
    ],
  },
  {
    email: 'ananya.iyer@skillswap.edu',
    name: 'Ananya Iyer',
    college: 'Metro Business & Tech University',
    department: 'Data Science',
    bio: 'Data analytics enthusiast fluent in Excel, SQL, and Python pandas. Want to sharpen marketing analytics and storytelling.',
    teach: [
      { slug: 'data-analytics', proficiency: 'advanced' },
      { slug: 'ms-excel', proficiency: 'advanced' },
      { slug: 'python', proficiency: 'intermediate' },
    ],
    learn: [
      { slug: 'digital-marketing', proficiency: 'beginner' },
      { slug: 'ui-ux', proficiency: 'beginner' },
      { slug: 'communication', proficiency: 'intermediate' },
    ],
  },
  {
    email: 'kabir.patel@skillswap.edu',
    name: 'Kabir Patel',
    college: 'National Institute of Technology',
    department: 'Cloud & Systems',
    bio: 'Linux & Kubernetes club lead. Happy to teach AWS architecture in exchange for TypeScript and algorithm interview prep.',
    teach: [
      { slug: 'aws', proficiency: 'advanced' },
      { slug: 'docker-kubernetes', proficiency: 'advanced' },
      { slug: 'linux', proficiency: 'advanced' },
    ],
    learn: [
      { slug: 'typescript', proficiency: 'intermediate' },
      { slug: 'nodejs', proficiency: 'intermediate' },
      { slug: 'dsa', proficiency: 'intermediate' },
    ],
  },
  {
    email: 'sneha.rao@skillswap.edu',
    name: 'Sneha Rao',
    college: 'Liberal Arts & Management College',
    department: 'Media & Communications',
    bio: 'Debate society president and technical writer. I help peers ace presentations and technical blogs while learning Python & data.',
    teach: [
      { slug: 'public-speaking', proficiency: 'advanced' },
      { slug: 'technical-writing', proficiency: 'advanced' },
      { slug: 'digital-marketing', proficiency: 'intermediate' },
    ],
    learn: [
      { slug: 'data-analytics', proficiency: 'beginner' },
      { slug: 'figma', proficiency: 'beginner' },
      { slug: 'python', proficiency: 'beginner' },
    ],
  },
];

async function ensureDemoUser(student, existingAuthUsers) {
  let authUser = existingAuthUsers.find(
    (u) => u.email?.toLowerCase() === student.email.toLowerCase()
  );

  if (!authUser) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: student.email,
      password: 'StudentSwap#2026',
      email_confirm: true,
      user_metadata: {
        name: student.name,
        college: student.college,
        department: student.department,
        role: 'student',
      },
    });
    if (error) throw error;
    authUser = data.user;
  }

  const { data: profile, error: profErr } = await supabaseAdmin
    .from('users')
    .upsert(
      {
        id: authUser.id,
        email: student.email,
        name: student.name,
        college: student.college,
        department: student.department,
        bio: student.bio,
        role: 'student',
        is_active: true,
        onboarding_completed: true,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (profErr) throw profErr;
  return profile;
}

async function seed() {
  if (!supabaseAdmin) {
    console.error('Supabase credentials are missing in backend/.env');
    process.exit(1);
  }

  console.log('1. Seeding skills catalog...');
  const { error: skillErr } = await supabaseAdmin
    .from('skills')
    .upsert(SKILLS_SEED, { onConflict: 'slug' });
  if (skillErr) throw skillErr;

  const { data: allSkills } = await supabaseAdmin.from('skills').select('*');
  const skillBySlug = new Map((allSkills || []).map((s) => [s.slug, s]));

  console.log('2. Seeding demo students...');
  const { data: authList } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existingAuthUsers = authList?.users || [];

  const studentProfiles = {};
  for (const student of DEMO_STUDENTS) {
    const profile = await ensureDemoUser(student, existingAuthUsers);
    studentProfiles[student.email] = profile;

    // Seed user_skills idempotently
    await supabaseAdmin.from('user_skills').delete().eq('user_id', profile.id);
    const rows = [
      ...student.teach
        .filter((s) => skillBySlug.has(s.slug))
        .map((s) => ({
          user_id: profile.id,
          skill_id: skillBySlug.get(s.slug).id,
          type: 'teach',
          proficiency: s.proficiency,
        })),
      ...student.learn
        .filter((s) => skillBySlug.has(s.slug))
        .map((s) => ({
          user_id: profile.id,
          skill_id: skillBySlug.get(s.slug).id,
          type: 'learn',
          proficiency: s.proficiency,
        })),
    ];
    if (rows.length > 0) {
      await supabaseAdmin.from('user_skills').insert(rows);
    }
  }

  const aarav = studentProfiles['aarav.sharma@skillswap.edu'];
  const maya = studentProfiles['maya.nair@skillswap.edu'];
  const rohan = studentProfiles['rohan.verma@skillswap.edu'];
  const kabir = studentProfiles['kabir.patel@skillswap.edu'];
  const ananya = studentProfiles['ananya.iyer@skillswap.edu'];
  const sneha = studentProfiles['sneha.rao@skillswap.edu'];

  console.log('3. Seeding sample exchange requests, sessions, messages, reviews & reports...');
  const { count: exCount } = await supabaseAdmin
    .from('exchange_requests')
    .select('id', { count: 'exact', head: true });

  if ((exCount || 0) === 0) {
    // Completed exchange: Aarav <-> Maya (Python <-> UI/UX)
    const { data: ex1 } = await supabaseAdmin
      .from('exchange_requests')
      .insert({
        requester_id: aarav.id,
        recipient_id: maya.id,
        offered_skill_id: skillBySlug.get('python').id,
        requested_skill_id: skillBySlug.get('ui-ux').id,
        message: 'Hi Maya! I can mentor you on Python fundamentals in exchange for UI/UX design feedback.',
        status: 'completed',
        compatibility_score: 92,
        responded_at: new Date(Date.now() - 10 * 86400000).toISOString(),
      })
      .select('*')
      .single();

    // Accepted exchange: Rohan <-> Kabir (TypeScript/Node <-> AWS/Docker)
    const { data: ex2 } = await supabaseAdmin
      .from('exchange_requests')
      .insert({
        requester_id: rohan.id,
        recipient_id: kabir.id,
        offered_skill_id: skillBySlug.get('typescript').id,
        requested_skill_id: skillBySlug.get('aws').id,
        message: 'Hey Kabir! Want to swap TypeScript & Node patterns for an AWS EC2/S3 walkthrough?',
        status: 'accepted',
        compatibility_score: 95,
        responded_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      })
      .select('*')
      .single();

    // Pending exchange: Sneha -> Aarav
    await supabaseAdmin.from('exchange_requests').insert({
      requester_id: sneha.id,
      recipient_id: aarav.id,
      offered_skill_id: skillBySlug.get('public-speaking').id,
      requested_skill_id: skillBySlug.get('python').id,
      message: 'Hi Aarav! Happy to coach your project demo pitch if you can walk me through Python basics.',
      status: 'pending',
      compatibility_score: 38,
    });

    // Pending exchange: Ananya -> Sneha
    await supabaseAdmin.from('exchange_requests').insert({
      requester_id: ananya.id,
      recipient_id: sneha.id,
      offered_skill_id: skillBySlug.get('data-analytics').id,
      requested_skill_id: skillBySlug.get('digital-marketing').id,
      message: 'Mutual match! Let us exchange Data Analytics for Digital Marketing.',
      status: 'pending',
      compatibility_score: 80,
    });

    // Completed session + upcoming session
    const { data: ses1 } = await supabaseAdmin
      .from('sessions')
      .insert({
        exchange_request_id: ex1.id,
        host_id: aarav.id,
        participant_id: maya.id,
        skill_id: skillBySlug.get('python').id,
        title: 'Python Basics & UI/UX Wireframe Swap',
        description: '45 mins Python data structures + 45 mins Figma wireframe critique.',
        scheduled_at: new Date(Date.now() - 5 * 86400000).toISOString(),
        duration_minutes: 90,
        meeting_link: 'https://meet.jit.si/skillswap-aarav-maya',
        location: 'Online',
        status: 'completed',
      })
      .select('*')
      .single();

    await supabaseAdmin.from('sessions').insert({
      exchange_request_id: ex2.id,
      host_id: kabir.id,
      participant_id: rohan.id,
      skill_id: skillBySlug.get('aws').id,
      title: 'AWS S3 + Docker Compose Hands-on',
      description: 'Deploying a Node + TypeScript API container cleanly.',
      scheduled_at: new Date(Date.now() + 2 * 86400000).toISOString(),
      duration_minutes: 60,
      meeting_link: 'https://meet.jit.si/skillswap-rohan-kabir',
      location: 'Online',
      status: 'scheduled',
    });

    // Messages
    await supabaseAdmin.from('messages').insert([
      {
        exchange_request_id: ex1.id,
        sender_id: aarav.id,
        receiver_id: maya.id,
        content: 'Hey Maya! Ready for our Python + UI/UX swap session?',
        is_read: true,
      },
      {
        exchange_request_id: ex1.id,
        sender_id: maya.id,
        receiver_id: aarav.id,
        content: 'Yes! I prepared a Figma file for your dashboard layout and my Python notebook.',
        is_read: true,
      },
      {
        exchange_request_id: ex2.id,
        sender_id: rohan.id,
        receiver_id: kabir.id,
        content: 'Thanks for accepting! Looking forward to learning AWS IAM & S3.',
        is_read: true,
      },
      {
        exchange_request_id: ex2.id,
        sender_id: kabir.id,
        receiver_id: rohan.id,
        content: 'Same here! Bring your TypeScript repo and we will containerize it live.',
        is_read: false,
      },
    ]);

    // Reviews
    await supabaseAdmin.from('reviews').insert([
      {
        session_id: ses1.id,
        exchange_request_id: ex1.id,
        reviewer_id: aarav.id,
        reviewee_id: maya.id,
        rating: 5,
        comment: 'Maya explained UI hierarchy and Figma auto-layout super clearly. Amazing mentor!',
      },
      {
        session_id: ses1.id,
        exchange_request_id: ex1.id,
        reviewer_id: maya.id,
        reviewee_id: aarav.id,
        rating: 5,
        comment: 'Aarav made Python functions and dictionaries click in one session!',
      },
    ]);

    // Notifications
    await supabaseAdmin.from('notifications').insert([
      {
        user_id: aarav.id,
        type: 'exchange_request',
        title: 'New Skill Exchange Request',
        body: 'Sneha Rao wants to exchange Public Speaking for Python.',
        link: '/requests',
      },
      {
        user_id: rohan.id,
        type: 'session_scheduled',
        title: 'Upcoming Learning Session',
        body: 'AWS S3 + Docker Compose Hands-on with Kabir Patel is scheduled.',
        link: '/sessions',
      },
    ]);

    // Sample report for Admin moderation queue
    await supabaseAdmin.from('reports').insert({
      reporter_id: maya.id,
      reported_user_id: sneha.id,
      reason: 'Scheduling no-show (test report)',
      details: 'Sample moderation report seeded for admin review workflow verification.',
      status: 'open',
    });
  }

  console.log('Seed completed successfully!');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
