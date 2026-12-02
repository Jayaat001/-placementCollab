// Timed MCQ practice sets. Each question lists the correct option TEXT in `answer`;
// `toQuestions()` converts it to `answerIndex` and throws if it is not one of the options,
// so a wrong answer key cannot be seeded silently.

const q = (question, options, answer, explanation) => ({ question, options, answer, explanation });

const sets = [
  /* ------------------------------------------------------------ aptitude */
  {
    title: "Percentages & Profit and Loss",
    slug: "percentages-profit-loss",
    category: "aptitude",
    difficulty: "Easy",
    durationMinutes: 15,
    description: "Percentage change, successive discounts, cost price and selling price: the most common questions in campus aptitude tests.",
    questions: [
      q("What is 15% of 240?", ["32", "36", "38", "42"], "36", "15% of 240 = 0.15 × 240 = 36."),
      q("A number increased by 20% becomes 180. What is the number?", ["144", "160", "150", "216"], "150", "1.2 × x = 180, so x = 180 ÷ 1.2 = 150."),
      q(
        "The price of an item is increased by 10% and then decreased by 10%. What is the net change?",
        ["No change", "1% increase", "2% decrease", "1% decrease"],
        "1% decrease",
        "1.10 × 0.90 = 0.99, so the final price is 99% of the original: a 1% decrease."
      ),
      q(
        "A shopkeeper buys an article for ₹400 and sells it for ₹500. What is the profit percentage?",
        ["25%", "20%", "30%", "100%"],
        "25%",
        "Profit = ₹100. Profit % = 100 ÷ 400 × 100 = 25% (always calculated on cost price)."
      ),
      q(
        "By selling an article for ₹720, a trader loses 10%. What is the cost price?",
        ["₹648", "₹792", "₹810", "₹800"],
        "₹800",
        "Selling at a 10% loss means SP = 0.9 × CP. So CP = 720 ÷ 0.9 = ₹800."
      ),
      q(
        "If the cost price of 12 pens equals the selling price of 10 pens, what is the profit percentage?",
        ["16.67%", "10%", "20%", "25%"],
        "20%",
        "Let each pen cost ₹1. SP of 10 pens = ₹12, so SP of one pen = ₹1.20. Profit = 20%."
      ),
      q(
        "Two successive discounts of 20% and 10% are equivalent to a single discount of:",
        ["30%", "27%", "25%", "28%"],
        "28%",
        "0.80 × 0.90 = 0.72, so the customer pays 72%: a single discount of 28%."
      ),
      q(
        "A town has a population of 10,000. It grows by 10% in the first year and by 20% in the second year. What is the population after two years?",
        ["13,200", "13,000", "13,310", "12,800"],
        "13,200",
        "10,000 × 1.1 = 11,000; 11,000 × 1.2 = 13,200."
      ),
      q(
        "A's salary is 25% more than B's. By what percentage is B's salary less than A's?",
        ["25%", "22.5%", "20%", "15%"],
        "20%",
        "If B = 100, A = 125. B is 25 less than A, and 25 ÷ 125 × 100 = 20%."
      ),
      q(
        "A trader marks an item 40% above cost price and then gives a 25% discount. What is the result?",
        ["5% loss", "5% profit", "15% profit", "10% profit"],
        "5% profit",
        "If CP = 100, the marked price is 140. After a 25% discount, SP = 140 × 0.75 = 105, which is a 5% profit."
      ),
    ],
  },
  {
    title: "Time, Speed, Distance & Work",
    slug: "time-speed-work",
    category: "aptitude",
    difficulty: "Medium",
    durationMinutes: 20,
    description: "Trains, boats and streams, average speed, and work-and-pipe problems solved with the LCM method.",
    questions: [
      q(
        "A train 150 m long passes a pole in 10 seconds. What is its speed?",
        ["45 km/h", "50 km/h", "54 km/h", "60 km/h"],
        "54 km/h",
        "Speed = 150 ÷ 10 = 15 m/s. To convert to km/h multiply by 18/5: 15 × 18/5 = 54 km/h."
      ),
      q(
        "A car covers 240 km in 4 hours. At what speed must it travel to cover the same distance in 3 hours?",
        ["70 km/h", "80 km/h", "75 km/h", "90 km/h"],
        "80 km/h",
        "Speed = distance ÷ time = 240 ÷ 3 = 80 km/h."
      ),
      q(
        "A man travels to a place at 40 km/h and returns along the same route at 60 km/h. What is his average speed for the whole journey?",
        ["50 km/h", "52 km/h", "45 km/h", "48 km/h"],
        "48 km/h",
        "For equal distances, average speed = 2xy ÷ (x + y) = 2 × 40 × 60 ÷ 100 = 48 km/h. It is not the simple average (50)."
      ),
      q(
        "Two trains 120 m and 180 m long run in opposite directions at 40 km/h and 50 km/h. How long do they take to cross each other?",
        ["12 seconds", "10 seconds", "15 seconds", "18 seconds"],
        "12 seconds",
        "Relative speed = 40 + 50 = 90 km/h = 25 m/s. Total length = 300 m. Time = 300 ÷ 25 = 12 s."
      ),
      q(
        "A boat's speed in still water is 15 km/h and the stream flows at 3 km/h. How long does the boat take to travel 36 km downstream?",
        ["1.5 hours", "2.5 hours", "3 hours", "2 hours"],
        "2 hours",
        "Downstream speed = 15 + 3 = 18 km/h. Time = 36 ÷ 18 = 2 hours."
      ),
      q(
        "A can finish a job in 10 days and B can finish it in 15 days. How long will they take working together?",
        ["5 days", "6 days", "7.5 days", "12.5 days"],
        "6 days",
        "Together they do 1/10 + 1/15 = 3/30 + 2/30 = 5/30 = 1/6 of the job per day, so they need 6 days."
      ),
      q(
        "A and B together finish a piece of work in 12 days. A alone can finish it in 20 days. How long would B take alone?",
        ["24 days", "25 days", "32 days", "30 days"],
        "30 days",
        "B's rate = 1/12 − 1/20 = 5/60 − 3/60 = 2/60 = 1/30, so B alone needs 30 days."
      ),
      q(
        "6 workers can build a wall in 8 days. How many days will 12 workers take, working at the same rate?",
        ["4 days", "2 days", "6 days", "16 days"],
        "4 days",
        "Total work = 6 × 8 = 48 worker-days. With 12 workers: 48 ÷ 12 = 4 days."
      ),
      q(
        "One pipe fills a tank in 6 hours and another empties it in 9 hours. If both are opened together, how long does it take to fill the empty tank?",
        ["12 hours", "18 hours", "15 hours", "3 hours"],
        "18 hours",
        "Net rate = 1/6 − 1/9 = 3/18 − 2/18 = 1/18 of the tank per hour, so it takes 18 hours."
      ),
      q(
        "Walking at 3/4 of his usual speed, a man reaches his office 20 minutes late. What is his usual travel time?",
        ["40 minutes", "75 minutes", "60 minutes", "80 minutes"],
        "60 minutes",
        "At 3/4 of the speed, the time becomes 4/3 of the usual time T. The extra time is T/3 = 20 minutes, so T = 60 minutes."
      ),
    ],
  },
  {
    title: "Number System, Ratios & Averages",
    slug: "numbers-ratios-averages",
    category: "aptitude",
    difficulty: "Medium",
    durationMinutes: 20,
    description: "HCF and LCM, divisibility, unit digits, remainders, ratios, averages and ages.",
    questions: [
      q("What is the LCM of 12, 18 and 24?", ["36", "48", "72", "144"], "72", "12 = 2²·3, 18 = 2·3², 24 = 2³·3. LCM = 2³ × 3² = 72."),
      q("What is the HCF of 84 and 126?", ["14", "42", "21", "63"], "42", "84 = 2²·3·7 and 126 = 2·3²·7. HCF = 2 × 3 × 7 = 42."),
      q(
        "What is the average of the first 10 natural numbers?",
        ["5", "6", "5.5", "10"],
        "5.5",
        "Sum = 10 × 11 ÷ 2 = 55. Average = 55 ÷ 10 = 5.5."
      ),
      q(
        "The average of 5 numbers is 20. When one number is removed, the average of the rest becomes 18. Which number was removed?",
        ["22", "24", "30", "28"],
        "28",
        "Sum of 5 numbers = 100. Sum of the remaining 4 = 4 × 18 = 72. Removed number = 100 − 72 = 28."
      ),
      q(
        "₹1,200 is divided in the ratio 3 : 5. What is the larger share?",
        ["₹750", "₹450", "₹700", "₹800"],
        "₹750",
        "Total parts = 8, so one part = ₹150. Larger share = 5 × 150 = ₹750."
      ),
      q(
        "If a : b = 2 : 3 and b : c = 4 : 5, what is a : c?",
        ["2 : 5", "6 : 5", "8 : 15", "3 : 4"],
        "8 : 15",
        "a/c = (a/b) × (b/c) = (2/3) × (4/5) = 8/15."
      ),
      q(
        "Which of these numbers is divisible by 9?",
        ["3,256", "7,121", "6,302", "4,518"],
        "4,518",
        "A number is divisible by 9 if its digit sum is. 4 + 5 + 1 + 8 = 18, which is divisible by 9. The others sum to 16, 11 and 11."
      ),
      q(
        "What is the unit digit of 7²³?",
        ["1", "3", "7", "9"],
        "3",
        "Unit digits of powers of 7 repeat every 4: 7, 9, 3, 1. 23 leaves remainder 3 when divided by 4, so the unit digit is the third in the cycle: 3."
      ),
      q(
        "The sum of the ages of a father and his son is 50 years. Five years ago the father was 7 times as old as the son. How old is the son now?",
        ["8 years", "12 years", "10 years", "15 years"],
        "10 years",
        "F + S = 50 and F − 5 = 7(S − 5), so F = 7S − 30. Substituting: 8S − 30 = 50, so S = 10. Check: the father is 40; five years ago they were 35 and 5."
      ),
      q(
        "What is the remainder when 2¹⁰ is divided by 7?",
        ["1", "2", "3", "4"],
        "2",
        "2¹⁰ = 1024, and 7 × 146 = 1022, so the remainder is 2. (Shortcut: 2³ = 8 leaves remainder 1, so 2¹⁰ = (2³)³ × 2 leaves remainder 2.)"
      ),
    ],
  },

  /* ----------------------------------------------------------- reasoning */
  {
    title: "Number Series & Coding-Decoding",
    slug: "series-coding-decoding",
    category: "reasoning",
    difficulty: "Easy",
    durationMinutes: 15,
    description: "Spot the pattern in number and letter series, find the odd one out, and crack letter-shift codes.",
    questions: [
      q("Find the next number: 2, 6, 12, 20, 30, ?", ["40", "36", "42", "44"], "42", "The terms are n(n + 1): 1×2, 2×3, 3×4, 4×5, 5×6. Next is 6 × 7 = 42."),
      q("Find the next number: 3, 9, 27, 81, ?", ["162", "324", "729", "243"], "243", "Each term is multiplied by 3. 81 × 3 = 243."),
      q("Find the next number: 1, 4, 9, 16, 25, ?", ["36", "30", "35", "49"], "36", "These are perfect squares 1², 2², 3², 4², 5². Next is 6² = 36."),
      q("Find the odd one out: 8, 27, 64, 100, 125", ["27", "100", "64", "125"], "100", "8, 27, 64 and 125 are perfect cubes (2³, 3³, 4³, 5³). 100 is not a cube."),
      q("Find the next number: 5, 11, 23, 47, ?", ["94", "96", "95", "92"], "95", "Each term is (previous × 2) + 1: 5→11→23→47→95."),
      q(
        "If CAT is coded as DBU, how is DOG coded?",
        ["CNF", "EPH", "EOH", "DPH"],
        "EPH",
        "Each letter moves one step forward: C→D, A→B, T→U. So D→E, O→P, G→H gives EPH."
      ),
      q(
        "If ACE = 9 (A = 1, C = 3, E = 5), what is BAD?",
        ["6", "8", "7", "9"],
        "7",
        "Add the letters' alphabet positions: B = 2, A = 1, D = 4, so BAD = 7."
      ),
      q(
        "If WATER is written as RETAW, how is GLASS written?",
        ["SSLAG", "SSALG", "GSALS", "SALSG"],
        "SSALG",
        "The word is simply reversed: GLASS → SSALG."
      ),
      q(
        "Find the next letter: A, C, F, J, O, ?",
        ["T", "V", "S", "U"],
        "U",
        "The gaps grow by one: +2, +3, +4, +5, +6. O is the 15th letter, and 15 + 6 = 21, which is U."
      ),
      q(
        "In a code, PEN is written as 16-5-14. How is INK written?",
        ["9-13-11", "9-14-11", "8-14-11", "9-14-12"],
        "9-14-11",
        "Each letter is replaced by its position in the alphabet: I = 9, N = 14, K = 11."
      ),
    ],
  },
  {
    title: "Blood Relations, Directions & Syllogisms",
    slug: "relations-directions-syllogisms",
    category: "reasoning",
    difficulty: "Medium",
    durationMinutes: 20,
    description: "Family trees, direction sense, ranking and calendars, plus classic two-statement syllogisms.",
    questions: [
      q(
        "Pointing to a man, Riya says, \"He is the son of my grandfather's only son.\" How is the man related to Riya?",
        ["Cousin", "Uncle", "Brother", "Nephew"],
        "Brother",
        "Riya's grandfather's only son is Riya's father. The son of Riya's father is her brother."
      ),
      q(
        "A is B's sister. C is B's mother. D is C's father. How is A related to D?",
        ["Daughter", "Granddaughter", "Grandmother", "Niece"],
        "Granddaughter",
        "A and B are siblings, so C is also A's mother. D is C's father, which makes A D's granddaughter."
      ),
      q(
        "X is the brother of Y. Y is the daughter of Z. Z is the husband of W. How is X related to W?",
        ["Nephew", "Brother", "Son", "Husband"],
        "Son",
        "Y is the daughter of Z and W (Z's wife). X is Y's brother, so X is W's son."
      ),
      q(
        "Ravi walks 5 km north, turns right and walks 3 km, then turns right again and walks 5 km. Where is he now relative to his starting point?",
        ["3 km West", "5 km North", "3 km East", "8 km East"],
        "3 km East",
        "North 5 km, then right (east) 3 km, then right (south) 5 km. The north and south legs cancel, leaving him 3 km east."
      ),
      q(
        "Meena faces north. She turns 90° clockwise and then 180° anticlockwise. Which direction is she facing now?",
        ["North", "South", "West", "East"],
        "West",
        "90° clockwise from north is east. Turning 180° from east (in either direction) gives west."
      ),
      q(
        "A man walks 6 km east and then 8 km north. What is the straight-line distance from his starting point?",
        ["12 km", "10 km", "14 km", "8 km"],
        "10 km",
        "The two legs form a right angle, so distance = √(6² + 8²) = √100 = 10 km."
      ),
      q(
        "Statements: All pens are books. All books are bags. Conclusions: I. All pens are bags. II. Some bags are pens.",
        ["Only I follows", "Only II follows", "Both I and II follow", "Neither follows"],
        "Both I and II follow",
        "Pens ⊂ books ⊂ bags, so all pens are bags (I). Since every pen is a bag, some bags are pens (II), the converse of I."
      ),
      q(
        "Statements: Some cats are dogs. No dog is a rat. Conclusions: I. Some cats are not rats. II. No cat is a rat.",
        ["Only I follows", "Only II follows", "Both I and II follow", "Neither follows"],
        "Only I follows",
        "The cats that are dogs cannot be rats, so some cats are not rats (I). Nothing is said about the other cats, so II does not follow."
      ),
      q(
        "In a row of 40 students, Aman is 12th from the left. What is his position from the right?",
        ["28th", "30th", "29th", "27th"],
        "29th",
        "Position from the right = total − position from the left + 1 = 40 − 12 + 1 = 29."
      ),
      q(
        "If today is Wednesday, what day of the week will it be 100 days from today?",
        ["Thursday", "Saturday", "Sunday", "Friday"],
        "Friday",
        "100 = 14 × 7 + 2, so after 100 days the weekday moves forward by 2: Wednesday → Friday."
      ),
    ],
  },

  /* -------------------------------------------------------------- verbal */
  {
    title: "Grammar & Sentence Correction",
    slug: "grammar-sentence-correction",
    category: "verbal",
    difficulty: "Easy",
    durationMinutes: 15,
    description: "Subject-verb agreement, tenses, articles, prepositions and spotting the error in a sentence.",
    questions: [
      q(
        "Choose the grammatically correct sentence.",
        ["She don't like coffee.", "She doesn't likes coffee.", "She doesn't like coffee.", "She not like coffee."],
        "She doesn't like coffee.",
        "With a third-person singular subject we use \"doesn't\", followed by the base form of the verb (\"like\")."
      ),
      q(
        "Fill in the blank: Neither the manager nor the employees ___ present at the meeting.",
        ["was", "is", "has been", "were"],
        "were",
        "With \"neither … nor\", the verb agrees with the nearer subject. \"Employees\" is plural, so \"were\" is correct."
      ),
      q(
        "Fill in the blank: He has been working here ___ 2022.",
        ["for", "since", "from", "by"],
        "since",
        "Use \"since\" with a point in time (since 2022) and \"for\" with a duration (for three years)."
      ),
      q(
        "Find the part with the error: \"Each of the students / have submitted / the assignment.\"",
        ["Each of the students", "have submitted", "the assignment", "No error"],
        "have submitted",
        "The subject is \"each\", which is singular, so the verb should be \"has submitted\"."
      ),
      q(
        "Choose the correct article: She is ___ honest person.",
        ["a", "the", "an", "no article"],
        "an",
        "\"Honest\" begins with a vowel sound (the h is silent), so it takes \"an\"."
      ),
      q(
        "Fill in the blank: If I ___ you, I would accept the offer.",
        ["am", "were", "will be", "have been"],
        "were",
        "Hypothetical conditionals use the subjunctive \"were\" for all subjects: \"If I were you…\"."
      ),
      q(
        "Choose the correct passive form of: \"The team completed the project.\"",
        [
          "The project is completed by the team.",
          "The project has been completed by the team.",
          "The project was completed by the team.",
          "The project had completed by the team.",
        ],
        "The project was completed by the team.",
        "The active sentence is in the simple past, so the passive uses \"was\" + past participle: \"was completed\"."
      ),
      q(
        "Fill in the blank: She was born ___ 15 August 2004.",
        ["in", "on", "at", "by"],
        "on",
        "Use \"on\" with specific dates and days, \"in\" with months and years, and \"at\" with clock times."
      ),
      q(
        "Fill in the blank: The quality of these products ___ improved.",
        ["have", "are", "has", "were"],
        "has",
        "The subject is \"quality\" (singular), not \"products\", so the verb is \"has\"."
      ),
      q(
        "Choose the correctly spelled word.",
        ["Accomodate", "Acommodate", "Acomodate", "Accommodate"],
        "Accommodate",
        "\"Accommodate\" has a double c and a double m."
      ),
    ],
  },
  {
    title: "Vocabulary: Synonyms, Antonyms & Idioms",
    slug: "vocabulary-synonyms-antonyms",
    category: "verbal",
    difficulty: "Medium",
    durationMinutes: 15,
    description: "High-frequency words and idioms from placement verbal sections, with the meaning explained for each.",
    questions: [
      q("Choose the synonym of ABUNDANT.", ["Scarce", "Rare", "Plentiful", "Tiny"], "Plentiful", "Abundant means existing in large quantities, i.e. plentiful. Scarce and rare are antonyms."),
      q("Choose the antonym of TRANSPARENT.", ["Clear", "Opaque", "Visible", "Lucid"], "Opaque", "Transparent means you can see through it. Opaque means light cannot pass through."),
      q("Choose the synonym of METICULOUS.", ["Careless", "Hasty", "Indifferent", "Thorough"], "Thorough", "Meticulous means showing great attention to detail, i.e. very careful and thorough."),
      q("Choose the antonym of EXPAND.", ["Contract", "Enlarge", "Extend", "Spread"], "Contract", "Expand means to become larger. Contract means to become smaller."),
      q(
        "What does the idiom \"break the ice\" mean?",
        ["To break something valuable", "To start a conversation in an awkward situation", "To end a friendship", "To cool a drink"],
        "To start a conversation in an awkward situation",
        "To break the ice is to say or do something that eases tension when people meet for the first time."
      ),
      q(
        "What does the idiom \"a piece of cake\" mean?",
        ["A small reward", "A difficult task", "Something very easy", "A celebration"],
        "Something very easy",
        "\"A piece of cake\" describes a task that is very easy to do."
      ),
      q("Choose the synonym of CANDID.", ["Secretive", "Frank", "Rude", "Shy"], "Frank", "Candid means truthful and straightforward, i.e. frank."),
      q("Choose the antonym of BENEVOLENT.", ["Kind", "Generous", "Charitable", "Malevolent"], "Malevolent", "Benevolent means well-meaning and kind. Malevolent means wishing harm to others."),
      q(
        "Choose one word for: a person who can speak many languages.",
        ["Linguist", "Translator", "Polyglot", "Bilingual"],
        "Polyglot",
        "A polyglot speaks several languages. A linguist studies language scientifically, and bilingual means exactly two languages."
      ),
      q(
        "What does the idiom \"burn the midnight oil\" mean?",
        ["To waste resources", "To start a fire", "To get angry", "To work late into the night"],
        "To work late into the night",
        "To burn the midnight oil is to stay up late working or studying."
      ),
    ],
  },

  /* ----------------------------------------------------------- technical */
  {
    title: "DBMS & SQL Fundamentals",
    slug: "dbms-sql-fundamentals",
    category: "technical",
    difficulty: "Medium",
    durationMinutes: 20,
    description: "Keys, normal forms, joins, ACID properties and core SQL commands asked in technical MCQ rounds.",
    questions: [
      q(
        "Which DDL command quickly removes all rows from a table while keeping the table's structure?",
        ["DROP TABLE", "TRUNCATE TABLE", "ALTER TABLE", "RENAME TABLE"],
        "TRUNCATE TABLE",
        "TRUNCATE removes every row but keeps the table definition. DROP removes the table itself."
      ),
      q(
        "Which constraint uniquely identifies each row of a table and does not allow NULL values?",
        ["UNIQUE", "FOREIGN KEY", "PRIMARY KEY", "CHECK"],
        "PRIMARY KEY",
        "A PRIMARY KEY is both unique and NOT NULL. A UNIQUE constraint still allows NULL values."
      ),
      q(
        "Which normal form removes partial dependencies of non-key attributes on part of a composite key?",
        ["1NF", "2NF", "3NF", "BCNF"],
        "2NF",
        "2NF requires 1NF plus no partial dependency on a composite candidate key. 3NF then removes transitive dependencies."
      ),
      q(
        "Which clause filters groups after a GROUP BY?",
        ["WHERE", "ORDER BY", "HAVING", "LIMIT"],
        "HAVING",
        "WHERE filters rows before grouping. HAVING filters the grouped results, e.g. HAVING COUNT(*) > 5."
      ),
      q(
        "Which join returns all rows from the left table plus the matching rows from the right table?",
        ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "CROSS JOIN"],
        "LEFT JOIN",
        "A LEFT (OUTER) JOIN keeps every left-table row and fills in NULLs where there is no match on the right."
      ),
      q(
        "In the ACID properties of a transaction, what does the \"I\" stand for?",
        ["Integrity", "Indexing", "Independence", "Isolation"],
        "Isolation",
        "ACID = Atomicity, Consistency, Isolation, Durability. Isolation means concurrent transactions do not interfere with each other."
      ),
      q(
        "What does SELECT COUNT(*) FROM employees; return?",
        ["The number of columns in employees", "The number of rows in employees", "The sum of all values", "The number of non-NULL values in the first column"],
        "The number of rows in employees",
        "COUNT(*) counts rows, including rows that contain NULLs. COUNT(column) counts only that column's non-NULL values."
      ),
      q(
        "Which SQL command gives a user access privileges on a database object?",
        ["COMMIT", "GRANT", "REVOKE", "ALLOW"],
        "GRANT",
        "GRANT gives privileges and REVOKE takes them away. Both are DCL (Data Control Language) commands."
      ),
      q(
        "What is a foreign key mainly used for?",
        ["Speeding up queries", "Uniquely identifying rows", "Enforcing referential integrity between tables", "Encrypting columns"],
        "Enforcing referential integrity between tables",
        "A foreign key makes sure a value in one table refers to an existing row in another table."
      ),
      q(
        "Which of these is a DML (Data Manipulation Language) command?",
        ["CREATE", "DROP", "ALTER", "UPDATE"],
        "UPDATE",
        "DML commands change data: SELECT, INSERT, UPDATE, DELETE. CREATE, DROP and ALTER are DDL commands that change structure."
      ),
    ],
  },
  {
    title: "Programming & OOP Concepts",
    slug: "programming-oop-concepts",
    category: "technical",
    difficulty: "Medium",
    durationMinutes: 20,
    description: "OOP pillars, time complexity, data structures, and Java and JavaScript fundamentals.",
    questions: [
      q(
        "Bundling data with the methods that operate on it, and restricting direct access to that data, is called:",
        ["Inheritance", "Polymorphism", "Encapsulation", "Abstraction"],
        "Encapsulation",
        "Encapsulation keeps state private and exposes it only through methods (e.g. private fields with getters/setters)."
      ),
      q(
        "Method overloading is an example of:",
        ["Run-time polymorphism", "Compile-time polymorphism", "Inheritance", "Encapsulation"],
        "Compile-time polymorphism",
        "Overloaded methods are resolved by the compiler from their parameter lists. Overriding is resolved at run time."
      ),
      q(
        "What is the time complexity of binary search on a sorted array of n elements?",
        ["O(n)", "O(n log n)", "O(1)", "O(log n)"],
        "O(log n)",
        "Each step halves the search range, so at most about log₂ n comparisons are needed."
      ),
      q(
        "Which data structure follows the Last-In, First-Out (LIFO) principle?",
        ["Queue", "Stack", "Heap", "Linked list"],
        "Stack",
        "A stack pushes and pops from the same end, so the last element added is the first removed. A queue is FIFO."
      ),
      q(
        "In Java, which keyword does a class use to inherit from another class?",
        ["implements", "inherits", "extends", "super"],
        "extends",
        "A class uses \"extends\" for another class and \"implements\" for interfaces. \"super\" refers to the parent class."
      ),
      q(
        "In JavaScript, what does typeof null return?",
        ["\"null\"", "\"object\"", "\"undefined\"", "\"number\""],
        "\"object\"",
        "typeof null is \"object\". This is a long-standing quirk of the language kept for backward compatibility."
      ),
      q(
        "Which of these is NOT an access modifier in Java?",
        ["public", "private", "protected", "internal"],
        "internal",
        "Java has public, protected, private and default (package-private). \"internal\" is a C# and Kotlin keyword, not Java."
      ),
      q(
        "What is the worst-case time complexity of quicksort?",
        ["O(n log n)", "O(n)", "O(n²)", "O(log n)"],
        "O(n²)",
        "If the pivot is always the smallest or largest element (e.g. an already sorted array with a naive pivot), quicksort makes n levels of partitioning, giving O(n²). Its average case is O(n log n)."
      ),
      q(
        "A class that cannot be instantiated and may contain abstract methods is called:",
        ["A final class", "An abstract class", "A static class", "A sealed class"],
        "An abstract class",
        "An abstract class is a base for subclasses: you cannot create objects of it directly."
      ),
      q(
        "What does console.log(0.1 + 0.2 === 0.3) print in JavaScript?",
        ["true", "undefined", "false", "TypeError"],
        "false",
        "Floating-point rounding makes 0.1 + 0.2 equal 0.30000000000000004, so the strict comparison is false."
      ),
    ],
  },
];

// Converts `answer` text into `answerIndex` (throws on a bad key)
const toQuestions = (set) =>
  set.questions.map((item, i) => {
    const answerIndex = item.options.indexOf(item.answer);
    if (answerIndex === -1) throw new Error(`Practice set "${set.slug}" question ${i + 1}: answer "${item.answer}" is not one of its options`);
    if (new Set(item.options).size !== item.options.length) throw new Error(`Practice set "${set.slug}" question ${i + 1}: duplicate options`);
    return { question: item.question, options: item.options, answerIndex, explanation: item.explanation };
  });

module.exports = { sets, toQuestions };
