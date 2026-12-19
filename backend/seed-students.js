require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

const DEPT_ID = '6af80c8f4e30e267d8d02fc2';
const COURSES = {
  BSCIT: { id: '6af80cd74e30e267d8d02ff7', code: 'BSIT', semesters: 6, perSem: 20 },
  BCA:   { id: '6af80d184e30e267d8d03007', code: 'BCA',  semesters: 6, perSem: 20 },
  MSCIT: { id: '6af80cfc4e30e267d8d02fff', code: 'MSIT', semesters: 4, perSem: 15 },
  MCA:   { id: '6af80d324e30e267d8d0300f', code: 'MCA',  semesters: 4, perSem: 15 },
};

// Gujarati first names (male & female)
const firstNamesMale = [
  'Aarav', 'Arjun', 'Dhruv', 'Harsh', 'Jay', 'Karan', 'Manav', 'Nikhil',
  'Parth', 'Raj', 'Sahil', 'Tanmay', 'Uday', 'Veer', 'Yash', 'Vivaan',
  'Rohan', 'Darshan', 'Keyur', 'Mihir', 'Rishi', 'Siddharth', 'Vatsal',
  'Hardik', 'Jeet', 'Krish', 'Laksh', 'Meet', 'Neel', 'Om', 'Pranav',
  'Rudra', 'Shubham', 'Tushar', 'Viraj', 'Chirag', 'Dev', 'Gaurav',
  'Het', 'Ishaan', 'Jaymin', 'Kartik', 'Manan', 'Naman', 'Piyush',
  'Rahul', 'Sagar', 'Tejas', 'Vishal', 'Aditya', 'Bhavesh', 'Chintan',
  'Dhrumil', 'Fenil', 'Garvit', 'Himanshu', 'Jigar', 'Kunal', 'Lav',
];

const firstNamesFemale = [
  'Aanya', 'Ananya', 'Diya', 'Isha', 'Kavya', 'Meera', 'Nisha', 'Pooja',
  'Riya', 'Sara', 'Tanvi', 'Vidhi', 'Zara', 'Priya', 'Shreya', 'Aisha',
  'Bhumi', 'Charmi', 'Drashti', 'Ekta', 'Foram', 'Gargi', 'Heer',
  'Janvi', 'Khushi', 'Mahi', 'Navya', 'Pari', 'Riddhi', 'Siddhi',
  'Trisha', 'Urvi', 'Vaidehi', 'Yashvi', 'Kiara', 'Dhwani', 'Feni',
  'Hinal', 'Jenish', 'Kruti', 'Mitali', 'Nidhi', 'Palak', 'Rinku',
  'Sneha', 'Twisha', 'Urja', 'Vrunda', 'Yukta', 'Avni', 'Bhoomi',
];

const lastNames = [
  'Patel', 'Shah', 'Mehta', 'Desai', 'Joshi', 'Trivedi', 'Pandya',
  'Modi', 'Bhatt', 'Parmar', 'Chauhan', 'Solanki', 'Raval', 'Dave',
  'Vyas', 'Rana', 'Gohil', 'Thakkar', 'Makwana', 'Chavda', 'Soni',
  'Amin', 'Panchal', 'Suthar', 'Prajapati', 'Darji', 'Thakor',
  'Vaghela', 'Rathod', 'Jadeja', 'Dabhi', 'Dobariya', 'Kothari',
  'Nagar', 'Bhalodi', 'Savani', 'Nakum', 'Savaliya', 'Ramani',
  'Kakadia', 'Gadhavi', 'Limbani', 'Virani', 'Bhadreshwara', 'Vegad',
];

const fatherNamesMale = [
  'Rajesh', 'Mahesh', 'Suresh', 'Ramesh', 'Dinesh', 'Nilesh', 'Hitesh',
  'Jignesh', 'Alpesh', 'Kamlesh', 'Mukesh', 'Naresh', 'Paresh', 'Rakesh',
  'Sandip', 'Tushar', 'Umesh', 'Vikram', 'Yogesh', 'Ashok', 'Bharat',
  'Chandresh', 'Dharmesh', 'Girish', 'Haresh', 'Jayesh', 'Kalpesh',
  'Manish', 'Pravin', 'Sanjay', 'Vinod', 'Brijesh', 'Jigar', 'Kishan',
];

// Division assignment
const divisions = ['A', 'B'];

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // Clear existing students
  const defaultHashedPassword = await bcrypt.hash('Student@123', 12);
  const deleted = await User.deleteMany({ role: 'student' });
  console.log(`Cleared ${deleted.deletedCount} existing students\n`);

  let totalStudents = 0;
  // Starting year for enrollment based on semester
  // For 2026-2027 academic year:
  // Sem 1 students joined in 2026, Sem 3 in 2025, Sem 5 in 2024 (UG)
  // Sem 1 PG joined in 2026, Sem 3 PG in 2025

  const allFirstNames = shuffleArray([...firstNamesMale, ...firstNamesFemale]);
  let nameIdx = 0;

  for (const [courseName, course] of Object.entries(COURSES)) {
    console.log(`\n══ ${courseName} ══`);

    for (let sem = 1; sem <= course.semesters; sem++) {
      const students = [];
      // Enrollment year: current sem students joined earlier
      const joinYear = 2027 - Math.ceil(sem / 2);

      for (let i = 0; i < course.perSem; i++) {
        const isFemale = Math.random() < 0.4;
        const firstName = isFemale
          ? firstNamesFemale[Math.floor(Math.random() * firstNamesFemale.length)]
          : firstNamesMale[Math.floor(Math.random() * firstNamesMale.length)];
        const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
        const fatherName = fatherNamesMale[Math.floor(Math.random() * fatherNamesMale.length)];

        const fullName = `${lastName.toUpperCase()} ${firstName.toUpperCase()} ${fatherName.toUpperCase()}`;
        const rollNum = String(i + 1).padStart(2, '0');
        const enrollNo = `${course.code}${joinYear}${String(sem).padStart(2, '0')}${rollNum}`;
        const rollNo = `${course.code}${sem}${rollNum}`;
        const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${enrollNo.slice(-4)}@student.edu.in`;
        const division = divisions[i < course.perSem / 2 ? 0 : 1];

        students.push({
          name: fullName,
          email: email,
          password: defaultHashedPassword,
          role: 'student',
          department: DEPT_ID,
          course: course.id,
          enrollmentNo: enrollNo,
          rollNo: rollNo,
          semester: sem,
          division: division,
          isActive: true,
        });
      }

      // Bulk create
      await User.insertMany(students);
      totalStudents += students.length;
      console.log(`  Sem ${sem}: ${students.length} students (Div A: ${Math.ceil(course.perSem/2)}, Div B: ${Math.floor(course.perSem/2)})`);
    }
  }

  console.log(`\n═══════════════════════════════════════`);
  console.log(`Total Students Created: ${totalStudents}`);
  console.log(`Default Password: Student@123`);
  console.log(`═══════════════════════════════════════`);
  console.log('Done!');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });

