// Sample placement resources (isSample: true) covering all 8 categories.

const resources = [
  // aptitude
  {
    category: "aptitude",
    companyName: "Quantitative Aptitude",
    role: "Percentages, Profit & Loss",
    description: "Core formulas for percentage change, successive discounts, profit/loss and simple vs compound interest, with 20 timed practice problems. Tip: convert percentages to fractions (12.5% = 1/8) to save time.",
  },
  {
    category: "aptitude",
    companyName: "Quantitative Aptitude",
    role: "Time, Speed & Work",
    description: "Relative speed, trains and boats and streams, plus work-rate problems using the LCM method. Covers the question patterns that appear most often in TCS NQT and AMCAT.",
  },
  // reasoning
  {
    category: "reasoning",
    companyName: "Logical Reasoning",
    role: "Seating Arrangements & Puzzles",
    description: "A step-by-step method for linear and circular arrangements: draw the slots, place the definite clues first, then branch on the conditional ones. Includes 10 practice puzzles of increasing difficulty.",
  },
  {
    category: "reasoning",
    companyName: "Logical Reasoning",
    role: "Blood Relations, Coding-Decoding & Series",
    description: "Family-tree notation for blood-relation questions, common letter-shift and reverse-coding patterns, and number-series tricks (differences, squares/cubes, alternating series).",
  },
  // verbal
  {
    category: "verbal",
    companyName: "Verbal Ability",
    role: "Reading Comprehension",
    description: "How to skim a passage for structure, identify the author's tone and answer inference questions. Practise with 5 passages and time yourself to 6 minutes each.",
  },
  {
    category: "verbal",
    companyName: "Verbal Ability",
    role: "Grammar, Sentence Correction & Vocabulary",
    description: "Subject-verb agreement, tenses, articles and prepositions, plus 100 high-frequency words with usage examples for synonyms, antonyms and fill-in-the-blank questions.",
  },
  // technical
  {
    category: "technical",
    companyName: "Technical Round",
    role: "Core CS Fundamentals (OS, DBMS, CN)",
    description: "Revision sheet of the most-asked topics: processes vs threads, deadlocks, paging; normalization, ACID, indexing; OSI vs TCP/IP, TCP vs UDP, DNS and HTTP. Pair it with the Interview module's Technical category.",
  },
  {
    category: "technical",
    companyName: "Technical Round",
    role: "Coding Round Strategy",
    description: "How to approach a 60–90 minute online coding test: read every problem first, solve the easiest one fully, handle edge cases (empty input, overflow), and test with custom inputs before submitting.",
  },
  // hr
  {
    category: "hr",
    companyName: "HR Round",
    role: "Common HR Questions",
    description: "Prepared frameworks for 'Tell me about yourself', strengths and weaknesses, 'Why this company?', relocation and shift questions, and salary expectations as a fresher.",
  },
  {
    category: "hr",
    companyName: "HR Round",
    role: "STAR Method for Behavioural Questions",
    description: "Structure answers as Situation, Task, Action, Result. Prepare five stories (teamwork, conflict, failure, leadership, tight deadline) from projects and internships, and reuse them across questions.",
  },
  // company
  {
    category: "company",
    companyName: "Tata Consultancy Services",
    role: "Assistant System Engineer (Sample)",
    description: "Sample drive: TCS NQT covering numerical, verbal and reasoning ability plus programming logic and 2 coding questions, followed by a technical and managerial/HR interview. Eligibility is typically 60% throughout with no active backlogs.",
  },
  {
    category: "company",
    companyName: "Infosys",
    role: "Systems Engineer (Sample)",
    description: "Sample drive: online test on reasoning, maths, verbal, pseudocode and puzzles, followed by a technical interview on your projects, OOP and SQL basics. Specialist Programmer roles add a harder 3-question coding round.",
  },
  {
    category: "company",
    companyName: "Accenture",
    role: "Associate Software Engineer (Sample)",
    description: "Sample drive: cognitive and technical assessment, a coding round with 2 problems, and a communication assessment, followed by an interview. Focus on MS Office, networking and cloud fundamentals for the technical section.",
  },
  {
    category: "company",
    companyName: "Wipro",
    role: "Project Engineer (Sample)",
    description: "Sample drive: aptitude, written communication (essay) and 2 coding problems in the online assessment, then a combined technical and HR interview. Revise arrays and strings problems and be ready to explain your final-year project.",
  },
  // experience
  {
    category: "experience",
    companyName: "Interview Experience",
    role: "Product Company SDE Intern (Sample)",
    description: "Sample experience: an online round with 2 DSA problems (sliding window, BFS on a grid), then two technical interviews on trees, hashing and a low-level design discussion of a parking lot, and a short culture-fit round. Key lesson: think aloud and state complexity.",
  },
  {
    category: "experience",
    companyName: "Interview Experience",
    role: "Service Company Graduate Trainee (Sample)",
    description: "Sample experience: aptitude test, then a technical round covering OOP pillars, SQL joins and a palindrome program, then HR questions about relocation and night shifts. Key lesson: know every line of your resume.",
  },
  // roadmap
  {
    category: "roadmap",
    companyName: "Placement Roadmap",
    role: "90-Day Placement Preparation Plan",
    description: "Weeks 1–4: one language plus arrays/strings/hashing and daily aptitude. Weeks 5–8: linked lists, stacks, trees, graphs and DP basics, plus CS fundamentals. Weeks 9–12: mock tests, interview Q&A, resume polish and company-specific practice.",
  },
  {
    category: "roadmap",
    companyName: "Placement Roadmap",
    role: "Full-Stack (MERN) Developer Roadmap",
    description: "HTML/CSS -> JavaScript -> React -> Node and Express -> MongoDB -> authentication and deployment. Build 3 projects of increasing scope (a portfolio, a CRUD app with auth, and a full-stack project with charts) to showcase on your resume.",
  },
];

module.exports = { resources };
