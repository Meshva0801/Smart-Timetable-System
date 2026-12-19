require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Faculty = require('./models/Faculty');
const Semester = require('./models/Semester');
const Subject = require('./models/Subject');

const DEPT_ID = '6af80c8f4e30e267d8d02fc2'; // DEPARTMENT OF COMPUTER APPLICATIONS
const COURSES = {
  BSCIT: '6af80cd74e30e267d8d02ff7',  // B.SC IT - 6 semesters
  MSCIT: '6af80cfc4e30e267d8d02fff',  // M.SC IT - 4 semesters
  BCA:   '6af80d184e30e267d8d03007',  // BCA - 6 semesters
  MCA:   '6af80d324e30e267d8d0300f',  // MCA - 4 semesters
};

const YEAR = '2026-2027';

// ── Faculty data ──
const facultyData = [
  { name: 'DR. DHAVAL PATEL',     email: 'dhavalpatel@gmail.com',     empId: 'FAC001', designation: 'HOD',                 specialization: 'Data Science & AI',         qualification: 'Ph.D. Computer Science' },
  { name: 'POOJA GANDHI',         email: 'poojagandhi@gmail.com',     empId: 'FAC002', designation: 'Associate Professor',  specialization: 'Software Engineering',      qualification: 'M.Tech Software Engineering' },
  { name: 'SARFARAJ PATEL',       email: 'sarfarajpatel@gmail.com',   empId: 'FAC003', designation: 'Assistant Professor',  specialization: 'Web Technologies',          qualification: 'MCA' },
  { name: 'ANKUR DEY',            email: 'ankurdey@gmail.com',        empId: 'FAC004', designation: 'Assistant Professor',  specialization: 'Networking & Security',     qualification: 'M.Tech Network Security' },
  { name: 'PRIYA SHARMA',         email: 'priyasharma@gmail.com',     empId: 'FAC005', designation: 'Assistant Professor',  specialization: 'Database Systems',          qualification: 'M.Sc. IT' },
  { name: 'RAJESH KUMAR',         email: 'rajeshkumar@gmail.com',     empId: 'FAC006', designation: 'Lecturer',             specialization: 'Programming Languages',     qualification: 'MCA' },
  { name: 'NISHA MODI',           email: 'nishamodi@gmail.com',       empId: 'FAC007', designation: 'Assistant Professor',  specialization: 'Operating Systems',         qualification: 'M.Tech CS' },
  { name: 'HARDIK TRIVEDI',       email: 'hardiktrivedi@gmail.com',   empId: 'FAC008', designation: 'Lecturer',             specialization: 'Mathematics & Statistics',  qualification: 'M.Sc. Mathematics' },
  { name: 'SNEHA DESAI',          email: 'snehadesai@gmail.com',      empId: 'FAC009', designation: 'Assistant Professor',  specialization: 'Cloud Computing',           qualification: 'M.Tech Cloud Computing' },
  { name: 'MIHIR JOSHI',          email: 'mihirjoshi@gmail.com',      empId: 'FAC010', designation: 'Lecturer',             specialization: 'Mobile App Development',    qualification: 'MCA' },
  { name: 'KAVITA BHATT',         email: 'kavitabhatt@gmail.com',     empId: 'FAC011', designation: 'Lab Assistant',        specialization: 'Hardware & Networking Lab',  qualification: 'B.Sc. IT' },
  { name: 'AMIT RAVAL',           email: 'amitraval@gmail.com',       empId: 'FAC012', designation: 'Assistant Professor',  specialization: 'Machine Learning',          qualification: 'M.Tech AI & ML' },
  { name: 'FORAM SHAH',           email: 'foramshah@gmail.com',       empId: 'FAC013', designation: 'Lecturer',             specialization: 'Communication Skills',      qualification: 'M.A. English' },
  { name: 'DEEP PANCHAL',         email: 'deeppanchal@gmail.com',     empId: 'FAC014', designation: 'Assistant Professor',  specialization: 'Cyber Security',            qualification: 'M.Tech Cyber Security' },
  { name: 'RUCHI VYAS',           email: 'ruchivyas@gmail.com',       empId: 'FAC015', designation: 'Lecturer',             specialization: 'IoT & Embedded Systems',    qualification: 'M.Sc. Electronics' },
];

// ── B.SC IT Subjects (6 semesters) ──
const bscitSubjects = {
  1: [
    { name: 'Programming in C',               code: 'BSIT101', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'C Programming Lab',              code: 'BSIT102', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Fundamentals of IT',             code: 'BSIT103', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Mathematics-I',                  code: 'BSIT104', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Communication Skills',           code: 'BSIT105', type: 'theory', lectureHours: 3, labHours: 0, credits: 3 },
    { name: 'Web Designing (HTML/CSS)',        code: 'BSIT106', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  2: [
    { name: 'Object Oriented Programming (C++)', code: 'BSIT201', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'C++ Programming Lab',               code: 'BSIT202', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Database Management Systems',        code: 'BSIT203', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'DBMS Lab',                           code: 'BSIT204', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Mathematics-II',                     code: 'BSIT205', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Digital Electronics',                code: 'BSIT206', type: 'theory', lectureHours: 3, labHours: 0, credits: 3 },
  ],
  3: [
    { name: 'Data Structures',           code: 'BSIT301', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Data Structures Lab',       code: 'BSIT302', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Operating Systems',         code: 'BSIT303', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Computer Networks',         code: 'BSIT304', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Java Programming',          code: 'BSIT305', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Java Programming Lab',      code: 'BSIT306', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  4: [
    { name: 'Python Programming',         code: 'BSIT401', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Python Lab',                 code: 'BSIT402', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Software Engineering',       code: 'BSIT403', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Web Development (PHP)',      code: 'BSIT404', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Web Development Lab',        code: 'BSIT405', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Statistics for IT',          code: 'BSIT406', type: 'theory', lectureHours: 3, labHours: 0, credits: 3 },
  ],
  5: [
    { name: 'Android Development',        code: 'BSIT501', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Android Lab',                code: 'BSIT502', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Cloud Computing',            code: 'BSIT503', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: '.NET Framework',             code: 'BSIT504', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: '.NET Lab',                   code: 'BSIT505', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Information Security',       code: 'BSIT506', type: 'elective', lectureHours: 3, labHours: 0, credits: 3 },
  ],
  6: [
    { name: 'Machine Learning',            code: 'BSIT601', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'ML Lab',                      code: 'BSIT602', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'IoT & Embedded Systems',      code: 'BSIT603', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Project Work',               code: 'BSIT604', type: 'lab',    lectureHours: 0, labHours: 6, credits: 6 },
    { name: 'Blockchain Technology',       code: 'BSIT605', type: 'elective', lectureHours: 3, labHours: 0, credits: 3 },
  ],
};

// ── BCA Subjects (6 semesters) ──
const bcaSubjects = {
  1: [
    { name: 'Programming Principles & Algorithms', code: 'BCA101', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'C Programming Lab',                   code: 'BCA102', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Computer Fundamentals',               code: 'BCA103', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Business Mathematics',                code: 'BCA104', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'English Communication',               code: 'BCA105', type: 'theory', lectureHours: 3, labHours: 0, credits: 3 },
    { name: 'Office Automation Lab',               code: 'BCA106', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  2: [
    { name: 'Data Structures using C',     code: 'BCA201', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Data Structures Lab',         code: 'BCA202', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'RDBMS Concepts',              code: 'BCA203', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'SQL Lab',                     code: 'BCA204', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Discrete Mathematics',        code: 'BCA205', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Digital Logic Design',        code: 'BCA206', type: 'theory', lectureHours: 3, labHours: 0, credits: 3 },
  ],
  3: [
    { name: 'Object Oriented Programming (Java)', code: 'BCA301', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Java Lab',                           code: 'BCA302', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Operating System Concepts',           code: 'BCA303', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Computer Architecture',               code: 'BCA304', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Web Technology (HTML/CSS/JS)',         code: 'BCA305', type: 'theory', lectureHours: 3, labHours: 0, credits: 3 },
    { name: 'Web Technology Lab',                  code: 'BCA306', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  4: [
    { name: 'Python Programming',         code: 'BCA401', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Python Lab',                 code: 'BCA402', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Computer Networking',         code: 'BCA403', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Software Engineering',        code: 'BCA404', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'E-Commerce',                 code: 'BCA405', type: 'theory', lectureHours: 3, labHours: 0, credits: 3 },
    { name: 'Linux Lab',                  code: 'BCA406', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  5: [
    { name: '.NET Technologies',           code: 'BCA501', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: '.NET Lab',                    code: 'BCA502', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Mobile Application Development', code: 'BCA503', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Data Mining & Warehousing',   code: 'BCA504', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Cyber Security Basics',       code: 'BCA505', type: 'elective', lectureHours: 3, labHours: 0, credits: 3 },
    { name: 'Mobile App Lab',             code: 'BCA506', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  6: [
    { name: 'Artificial Intelligence',     code: 'BCA601', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'AI Lab',                      code: 'BCA602', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Cloud Computing Fundamentals', code: 'BCA603', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Project Work',               code: 'BCA604', type: 'lab',    lectureHours: 0, labHours: 6, credits: 6 },
    { name: 'Big Data Analytics',          code: 'BCA605', type: 'elective', lectureHours: 3, labHours: 0, credits: 3 },
  ],
};

// ── M.SC IT Subjects (4 semesters) ──
const mscitSubjects = {
  1: [
    { name: 'Advanced Java Programming',    code: 'MSIT101', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Advanced Java Lab',            code: 'MSIT102', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Research Methodology',         code: 'MSIT103', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Advanced DBMS',               code: 'MSIT104', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Advanced Web Technologies',    code: 'MSIT105', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Advanced Web Tech Lab',        code: 'MSIT106', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  2: [
    { name: 'Data Science & Analytics',     code: 'MSIT201', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Data Science Lab',             code: 'MSIT202', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Advanced Networking',          code: 'MSIT203', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Cloud Infrastructure',         code: 'MSIT204', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Software Architecture',        code: 'MSIT205', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Cloud Lab',                    code: 'MSIT206', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  3: [
    { name: 'Deep Learning',               code: 'MSIT301', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Deep Learning Lab',            code: 'MSIT302', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Ethical Hacking & Forensics',  code: 'MSIT303', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'DevOps & CI/CD',              code: 'MSIT304', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Natural Language Processing',  code: 'MSIT305', type: 'elective', lectureHours: 3, labHours: 0, credits: 3 },
  ],
  4: [
    { name: 'Dissertation / Project',       code: 'MSIT401', type: 'lab',    lectureHours: 0, labHours: 8, credits: 10 },
    { name: 'Seminar & Viva-Voce',          code: 'MSIT402', type: 'theory', lectureHours: 2, labHours: 0, credits: 2 },
    { name: 'Advanced IoT',                 code: 'MSIT403', type: 'elective', lectureHours: 3, labHours: 0, credits: 3 },
  ],
};

// ── MCA Subjects (4 semesters) ──
const mcaSubjects = {
  1: [
    { name: 'Advanced Data Structures & Algorithms', code: 'MCA101', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'DSA Lab',                               code: 'MCA102', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Mathematical Foundations of CS',         code: 'MCA103', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Advanced DBMS & Data Warehousing',       code: 'MCA104', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Full Stack Web Development',             code: 'MCA105', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Full Stack Lab',                         code: 'MCA106', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  2: [
    { name: 'Machine Learning & AI',        code: 'MCA201', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'ML Lab',                       code: 'MCA202', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Advanced Operating Systems',   code: 'MCA203', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Advanced Computer Networks',   code: 'MCA204', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Agile Software Development',   code: 'MCA205', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Network Lab',                  code: 'MCA206', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  3: [
    { name: 'Cloud Computing & Virtualization', code: 'MCA301', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Cloud Lab',                        code: 'MCA302', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
    { name: 'Cyber Security & Cryptography',    code: 'MCA303', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Mobile Computing',                 code: 'MCA304', type: 'theory', lectureHours: 4, labHours: 0, credits: 4 },
    { name: 'Distributed Systems',              code: 'MCA305', type: 'elective', lectureHours: 3, labHours: 0, credits: 3 },
    { name: 'Mobile Computing Lab',             code: 'MCA306', type: 'lab',    lectureHours: 0, labHours: 4, credits: 2 },
  ],
  4: [
    { name: 'Major Project / Dissertation',  code: 'MCA401', type: 'lab',    lectureHours: 0, labHours: 8, credits: 10 },
    { name: 'Seminar & Viva-Voce',           code: 'MCA402', type: 'theory', lectureHours: 2, labHours: 0, credits: 2 },
    { name: 'Quantum Computing',             code: 'MCA403', type: 'elective', lectureHours: 3, labHours: 0, credits: 3 },
  ],
};

// Faculty assignment map (by index into facultyData)
// Spread faculty across subjects round-robin
async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // Clean existing seeded data
  await Subject.deleteMany({});
  await Semester.deleteMany({});
  await Faculty.deleteMany({});
  await User.deleteMany({ role: 'faculty' });
  console.log('Cleared existing semesters, subjects, faculty');

  // ── Create Faculty Users & Faculty records ──
  const facultyRecords = [];
  for (const f of facultyData) {
    const user = await User.create({
      name: f.name,
      email: f.email,
      password: 'Faculty@123',
      role: 'faculty',
      department: DEPT_ID,
      phone: '',
      isActive: true,
    });

    const faculty = await Faculty.create({
      user: user._id,
      employeeId: f.empId,
      department: DEPT_ID,
      designation: f.designation,
      specialization: f.specialization,
      qualification: f.qualification,
      isActive: true,
    });

    facultyRecords.push(faculty);
    console.log(`  Faculty: ${f.name} (${f.empId})`);
  }
  console.log(`Created ${facultyRecords.length} faculty members\n`);

  // ── Create Semesters & Subjects ──
  const allCourses = [
    { id: COURSES.BSCIT, name: 'B.SC IT', subjects: bscitSubjects, totalSem: 6 },
    { id: COURSES.BCA,   name: 'BCA',     subjects: bcaSubjects,   totalSem: 6 },
    { id: COURSES.MSCIT, name: 'M.SC IT', subjects: mscitSubjects, totalSem: 4 },
    { id: COURSES.MCA,   name: 'MCA',     subjects: mcaSubjects,   totalSem: 4 },
  ];

  let facIdx = 0; // round-robin faculty assignment
  let totalSubjects = 0;
  let totalSemesters = 0;

  for (const course of allCourses) {
    console.log(`── ${course.name} ──`);
    for (let sem = 1; sem <= course.totalSem; sem++) {
      const semester = await Semester.create({
        number: sem,
        course: course.id,
        year: YEAR,
        isActive: true,
      });
      totalSemesters++;
      console.log(`  Semester ${sem} created`);

      const subjects = course.subjects[sem];
      if (!subjects) continue;

      for (const sub of subjects) {
        const assignedFaculty = facultyRecords[facIdx % facultyRecords.length];
        facIdx++;

        await Subject.create({
          name: sub.name,
          code: sub.code,
          semester: semester._id,
          course: course.id,
          department: DEPT_ID,
          type: sub.type,
          lectureHours: sub.lectureHours,
          labHours: sub.labHours,
          credits: sub.credits,
          faculty: assignedFaculty._id,
          isActive: true,
        });
        totalSubjects++;
      }
      console.log(`    → ${subjects.length} subjects added`);
    }
    console.log('');
  }

  console.log('═══════════════════════════════════════');
  console.log(`Total Semesters: ${totalSemesters}`);
  console.log(`Total Subjects:  ${totalSubjects}`);
  console.log(`Total Faculty:   ${facultyRecords.length}`);
  console.log('═══════════════════════════════════════');
  console.log('Seed complete!');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });

