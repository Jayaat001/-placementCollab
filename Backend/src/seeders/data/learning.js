// 7 learning paths, each with ordered topics, study notes and practice exercises.

const paths = [
  {
    slug: "c",
    language: "C",
    overview: "C is a small, fast, procedural language that sits close to the hardware. Learning it builds a solid understanding of memory, pointers and how programs actually run, which pays off in every other language and in placement tests.",
    roadmap: ["Syntax, types and operators", "Control flow and functions", "Arrays and strings", "Pointers and memory", "Structures and file I/O", "Data structures in C"],
    topics: [
      {
        title: "Variables, Data Types and Operators",
        notes: `A C program starts at main(). Every variable has a fixed type declared up front:
- int (usually 4 bytes), char (1 byte), float (4 bytes), double (8 bytes).
- Modifiers: short, long, unsigned.
- printf/scanf use format specifiers: %d int, %c char, %f float, %lf double, %s string.

Operators: arithmetic (+ - * / %), relational (== != < >), logical (&& || !), bitwise (& | ^ ~ << >>) and assignment (=, +=). Integer division truncates: 7 / 2 == 3.`,
        exercises: [
          "Write a program that reads two integers and prints their sum, difference, product, quotient and remainder.",
          "Print the size of int, char, float and double using sizeof.",
          "Swap two numbers without a temporary variable using XOR.",
        ],
      },
      {
        title: "Control Flow and Functions",
        notes: `Decisions: if / else if / else and switch (remember break). Loops: for, while and do-while (runs at least once).

Functions declare a return type and parameters. C passes arguments by value, so to modify a caller's variable you pass its address (a pointer). Declare a prototype before use, or define the function above main. Recursion works, but every call uses stack space.`,
        exercises: [
          "Print all prime numbers between 1 and 100.",
          "Write a recursive function to compute the factorial of n.",
          "Use switch to build a simple calculator for + - * /.",
        ],
      },
      {
        title: "Arrays and Strings",
        notes: `An array is a fixed-size block of same-type elements: int a[5] = {1,2,3,4,5}; Indexing starts at 0, and C does not check bounds.

A string is a char array terminated by the null character. Use <string.h> for strlen, strcpy, strcat and strcmp. Always leave room for the terminator, and prefer fgets over gets for input.`,
        exercises: [
          "Find the largest and smallest element of an array.",
          "Reverse a string in place without using strrev.",
          "Count the vowels in a sentence read from the user.",
        ],
      },
      {
        title: "Pointers and Dynamic Memory",
        notes: `A pointer stores an address: int x = 5; int *p = &x; *p dereferences it. Arrays decay to a pointer to their first element, so a[i] == *(a + i).

Dynamic memory: malloc/calloc allocate on the heap, realloc resizes and free releases. Always check for NULL, free what you allocate, and never use a pointer after freeing it (dangling pointer).`,
        exercises: [
          "Write swap(int *a, int *b) and call it from main.",
          "Allocate an array of n integers with malloc, fill it and print the sum.",
          "Implement a singly linked list with insert and print functions.",
        ],
      },
      {
        title: "Structures and File Handling",
        notes: `struct groups related fields: struct Student { char name[50]; int roll; float cgpa; }; Access fields with . on a variable and -> through a pointer. typedef gives a shorter name.

Files: FILE *fp = fopen("data.txt", "r"); then fprintf/fscanf/fgets/fputs, and fclose(fp) when done. Modes are "r", "w", "a" and "rb"/"wb" for binary.`,
        exercises: [
          "Store 5 students in an array of structs and print the topper.",
          "Write student records to a file and read them back.",
        ],
      },
    ],
  },
  {
    slug: "cpp",
    language: "C++",
    overview: "C++ adds object-oriented and generic programming to C. With the Standard Template Library it is the most popular language for competitive programming and a strong choice for DSA rounds.",
    roadmap: ["C++ basics and I/O", "OOP: classes and objects", "Inheritance and polymorphism", "Templates and the STL", "Modern C++ features"],
    topics: [
      {
        title: "C++ Basics, References and I/O",
        notes: `Use cin / cout from <iostream>. Speed them up in contests with ios::sync_with_stdio(false); cin.tie(nullptr);

A reference (int &r = x;) is an alias that cannot be reseated. Pass large objects by const reference to avoid copies: void print(const vector<int>& v). Use std::string instead of char arrays, and auto to let the compiler infer types.`,
        exercises: [
          "Read n numbers into a vector and print their average.",
          "Write a function that doubles every element of a vector passed by reference.",
        ],
      },
      {
        title: "Classes, Objects and Constructors",
        notes: `A class bundles data and methods; members are private by default. Constructors initialise objects (prefer member initialiser lists), and destructors release resources.

RAII: tie a resource's lifetime to an object so it is freed automatically when the object goes out of scope. The Rule of Three/Five: if you define a destructor, copy or move operation, you probably need all of them.`,
        exercises: [
          "Create a BankAccount class with deposit, withdraw and a balance getter.",
          "Add a parameterised constructor and print a message in the destructor.",
        ],
      },
      {
        title: "Inheritance and Polymorphism",
        notes: `class Dog : public Animal { ... }; inherits public members. Mark base methods virtual so calls through a base pointer dispatch to the derived override at runtime. A pure virtual function (= 0) makes a class abstract.

Always give a polymorphic base class a virtual destructor. Use override to let the compiler check your overrides.`,
        exercises: [
          "Model Shape -> Circle, Rectangle with a virtual area() method.",
          "Store shapes in a vector<unique_ptr<Shape>> and print each area.",
        ],
      },
      {
        title: "The Standard Template Library",
        notes: `Containers: vector (dynamic array), deque, list, set/map (balanced BST, O(log n)), unordered_set/unordered_map (hash, O(1) average), stack, queue and priority_queue (max-heap by default).

Algorithms: sort, binary_search, lower_bound, upper_bound, reverse, accumulate, max_element. Iterate with range-for: for (auto& x : v).`,
        exercises: [
          "Count word frequencies with unordered_map.",
          "Use priority_queue to find the k largest numbers in an array.",
          "Sort a vector of pairs by second element using a lambda comparator.",
        ],
      },
    ],
  },
  {
    slug: "java",
    language: "Java",
    overview: "Java is a strongly typed, object-oriented language that runs on the JVM. It dominates enterprise backends and Android, and it is among the most common languages in campus placement coding rounds.",
    roadmap: ["Java syntax and types", "OOP in Java", "Exception handling", "Collections Framework", "Streams and lambdas", "Multithreading basics"],
    topics: [
      {
        title: "Java Basics and the JVM",
        notes: `Java source compiles to bytecode that runs on the JVM, which gives "write once, run anywhere". The JDK includes the compiler, the JRE runs programs, and the JVM executes bytecode.

Primitive types: byte, short, int, long, float, double, char, boolean. Everything else is an object reference. Strings are immutable; use StringBuilder to build strings in loops.`,
        exercises: [
          "Write a program that checks whether a number is an Armstrong number.",
          "Reverse a string using StringBuilder and compare it with the original to test for a palindrome.",
        ],
      },
      {
        title: "Object-Oriented Programming in Java",
        notes: `Classes, objects and constructors; this and super. Access modifiers: private, default (package), protected, public.

Java supports single inheritance for classes (extends) and multiple inheritance of type through interfaces (implements). Abstract classes can hold state; interfaces define contracts and can have default methods. Method overloading is resolved at compile time; overriding at runtime.`,
        exercises: [
          "Create an Employee base class with Manager and Developer subclasses that override calculateSalary().",
          "Define a Payable interface and implement it in two classes.",
        ],
      },
      {
        title: "Exception Handling",
        notes: `Checked exceptions (IOException) must be caught or declared with throws; unchecked ones (RuntimeException, NullPointerException) need not be.

Use try / catch / finally, or try-with-resources to close streams automatically. Throw specific exceptions with helpful messages, and create custom exceptions by extending Exception or RuntimeException.`,
        exercises: [
          "Read an integer from the user and handle InputMismatchException.",
          "Create an InsufficientBalanceException and throw it from withdraw().",
        ],
      },
      {
        title: "Collections Framework",
        notes: `List: ArrayList (fast random access), LinkedList. Set: HashSet, LinkedHashSet (insertion order), TreeSet (sorted). Map: HashMap, LinkedHashMap, TreeMap. Queue/Deque: ArrayDeque, PriorityQueue.

Override equals() and hashCode() together for objects used as keys. Sort with Collections.sort or list.sort(Comparator.comparing(...)).`,
        exercises: [
          "Find the first non-repeating character in a string using LinkedHashMap.",
          "Sort a list of students by CGPA descending, then by name.",
          "Remove duplicates from an ArrayList while preserving order.",
        ],
      },
      {
        title: "Streams and Lambdas",
        notes: `Lambdas give concise implementations of functional interfaces: (a, b) -> a + b. The Stream API processes collections declaratively: list.stream().filter(x -> x > 10).map(x -> x * 2).collect(Collectors.toList()).

Intermediate operations (filter, map, sorted) are lazy; a terminal operation (collect, forEach, reduce, count) triggers the work.`,
        exercises: [
          "From a list of integers, compute the sum of squares of the even numbers using streams.",
          "Group a list of words by length with Collectors.groupingBy.",
        ],
      },
    ],
  },
  {
    slug: "python",
    language: "Python",
    overview: "Python is a readable, batteries-included language used for scripting, web backends, data science and machine learning. Its concise syntax makes it great for quickly expressing algorithms in interviews.",
    roadmap: ["Syntax and data types", "Control flow and functions", "Lists, dicts, sets and tuples", "OOP in Python", "Modules, files and exceptions", "Libraries: NumPy and pandas"],
    topics: [
      {
        title: "Python Basics and Data Types",
        notes: `Python is dynamically typed and uses indentation for blocks. Core types: int (arbitrary precision), float, str, bool and None.

Strings are immutable and support slicing: s[::-1] reverses. f-strings format values: f"Hello {name}". Use input() to read text and int() / float() to convert it.`,
        exercises: [
          "Read a name and age and print a formatted greeting with an f-string.",
          "Check whether a string is a palindrome using slicing.",
        ],
      },
      {
        title: "Lists, Tuples, Sets and Dictionaries",
        notes: `list: ordered and mutable, with append, pop, sort and slicing. tuple: ordered and immutable. set: unique items with fast membership tests. dict: key -> value mapping with O(1) average lookups.

Comprehensions build collections concisely: [x * x for x in range(10) if x % 2 == 0]. collections.Counter and defaultdict make counting easy.`,
        exercises: [
          "Count word frequencies in a sentence with Counter and print the top 3.",
          "Remove duplicates from a list while keeping order.",
          "Invert a dictionary (values become keys).",
        ],
      },
      {
        title: "Functions and Functional Tools",
        notes: `Define functions with def; support default, keyword, *args and **kwargs parameters. Never use a mutable default argument (def f(x=[])); use None instead.

Functions are first-class: pass them around, use lambda for short ones, and combine with map, filter, sorted(key=...) and functools.reduce. Decorators wrap functions to add behaviour.`,
        exercises: [
          "Write a function that accepts any number of numbers and returns their average.",
          "Sort a list of (name, marks) tuples by marks descending using a lambda.",
          "Write a timing decorator that prints how long a function takes.",
        ],
      },
      {
        title: "Object-Oriented Python",
        notes: `class Student: with __init__(self, ...) as the constructor. Instance attributes live on self; class attributes are shared. Inheritance: class Topper(Student). Use super().__init__().

Dunder methods customise behaviour: __str__ for printing, __eq__ for comparison, __len__ and __iter__ for containers. @property creates managed attributes.`,
        exercises: [
          "Create a Rectangle class with area() and perimeter() and a readable __str__.",
          "Implement a Stack class with push, pop, peek and is_empty.",
        ],
      },
      {
        title: "Files, Modules and Exceptions",
        notes: `Open files with a context manager so they always close: with open("data.txt") as f: for line in f: ...

Handle errors with try / except / else / finally, and raise ValueError("message") for bad input. Organise code into modules and packages, and import with import x or from x import y. Use if __name__ == "__main__": for script entry points.`,
        exercises: [
          "Read a CSV of marks and print the class average.",
          "Ask for a number until the user enters a valid integer.",
        ],
      },
    ],
  },
  {
    slug: "javascript",
    language: "JavaScript",
    overview: "JavaScript is the language of the web. It runs in every browser and, with Node.js, on the server too. Mastering it is the foundation for React and the whole MERN stack.",
    roadmap: ["Syntax, types and operators", "Functions, scope and closures", "Arrays and objects", "DOM and events", "Asynchronous JavaScript", "ES6+ and modules"],
    topics: [
      {
        title: "Variables, Types and Operators",
        notes: `Declare with const by default and let when you need to reassign; avoid var. Primitive types: string, number, bigint, boolean, undefined, null and symbol. Everything else is an object.

Use === for comparison. Template literals (backticks) interpolate values with ${"$"}{expr}. typeof null is "object", which is a historical quirk.`,
        exercises: [
          "Write a function that returns the type of any value, correctly reporting 'null' and 'array'.",
          "Convert a temperature from Celsius to Fahrenheit using a template literal for output.",
        ],
      },
      {
        title: "Functions, Scope and Closures",
        notes: `Function declarations are hoisted; function expressions and arrow functions are not. Arrow functions do not have their own this, which makes them ideal for callbacks.

Scope is lexical: inner functions can see outer variables. A closure is a function that keeps access to those variables after the outer function returns, which is useful for private state and factories.`,
        exercises: [
          "Write makeCounter() that returns increment and getValue functions sharing private state.",
          "Implement a once(fn) helper that only runs fn the first time.",
          "Implement a debounce(fn, ms) function.",
        ],
      },
      {
        title: "Arrays and Objects",
        notes: `Key array methods: map, filter, reduce, find, some, every, includes and sort (pass a comparator for numbers!). Spread copies and merges: [...a, ...b], { ...obj, key: value }.

Destructuring pulls values out: const { name, age = 18 } = user; const [first, ...rest] = list. Object.keys/values/entries iterate objects.`,
        exercises: [
          "Given an array of products, compute the total price of in-stock items with filter and reduce.",
          "Group an array of people by city into an object.",
          "Deep-clone a nested object using structuredClone and explain how it differs from spread.",
        ],
      },
      {
        title: "Asynchronous JavaScript",
        notes: `Callbacks led to deeply nested code. Promises represent a future value: fetch(url).then(r => r.json()).catch(handleError).

async/await is syntax over promises: wrap awaits in try/catch. Run independent requests in parallel with Promise.all, and use Promise.allSettled when some may fail. Remember the event loop: promise callbacks (microtasks) run before setTimeout callbacks.`,
        exercises: [
          "Write sleep(ms) that returns a promise and use it with await.",
          "Fetch two APIs in parallel with Promise.all and combine the results.",
          "Predict the console output order of a snippet mixing setTimeout, Promise.then and console.log.",
        ],
      },
    ],
  },
  {
    slug: "react",
    language: "React.js",
    overview: "React is a component-based library for building user interfaces. You describe what the UI should look like for a given state, and React keeps the DOM in sync. It is the 'R' in MERN.",
    roadmap: ["JSX and components", "Props and state", "Hooks: useState and useEffect", "Lists, forms and events", "Routing with React Router", "Context, custom hooks and performance"],
    topics: [
      {
        title: "JSX and Components",
        notes: `Components are functions that return JSX, an HTML-like syntax that compiles to React.createElement calls. Component names start with a capital letter. Use className instead of class and camelCase event handlers (onClick).

Embed JavaScript expressions in braces. A component must return a single root element; use a fragment (<>...</>) to avoid extra divs.`,
        exercises: [
          "Build a ProfileCard component that shows a name, role and avatar.",
          "Compose a page from Header, Main and Footer components.",
        ],
      },
      {
        title: "Props, State and Events",
        notes: `Props pass data from parent to child and are read-only. State (useState) holds data that changes over time; calling the setter re-renders the component. Use the functional update form setCount(c => c + 1) when the new value depends on the old one.

Lift state up to the closest common parent when siblings need the same data, and pass callbacks down for children to report changes.`,
        exercises: [
          "Build a counter with increment, decrement and reset buttons.",
          "Build a controlled form with name and email fields and show the values live.",
          "Create a todo list where items can be added and toggled done.",
        ],
      },
      {
        title: "useEffect and Data Fetching",
        notes: `useEffect runs side effects after render. Control when it runs with the dependency array, and return a cleanup function for subscriptions and timers.

For fetching: track loading, error and data states, and abort stale requests (AbortController) in the cleanup. Never make the effect callback itself async; define an async function inside and call it.`,
        exercises: [
          "Fetch a list of users from a public API and render loading and error states.",
          "Build a live clock that updates every second and cleans up its interval.",
        ],
      },
      {
        title: "Routing, Context and Custom Hooks",
        notes: `React Router maps URLs to components: <Routes><Route path="/dsa" element={<DSA />} /></Routes>. Use useNavigate for redirects, useParams for URL parameters and nested routes with <Outlet /> for layouts.

Context shares global data (auth user, theme) without prop drilling. Extract reusable logic into custom hooks (useFetch, useDebounce, useLocalStorage); they are just functions whose names start with "use" and that call other hooks.`,
        exercises: [
          "Add Home, About and NotFound routes with a shared layout.",
          "Create an AuthContext that exposes user, login and logout.",
          "Write a useLocalStorage hook and use it to persist a theme setting.",
        ],
      },
    ],
  },
  {
    slug: "sql",
    language: "SQL",
    overview: "SQL is the standard language for relational databases. Almost every placement test includes SQL queries, and every backend developer needs to model, query and optimise relational data.",
    roadmap: ["Tables and basic SELECT", "Filtering and sorting", "Aggregation and GROUP BY", "Joins", "Subqueries and window functions", "Indexes and normalization"],
    topics: [
      {
        title: "SELECT, WHERE and ORDER BY",
        notes: `SELECT column_list FROM table WHERE condition ORDER BY column [ASC|DESC] LIMIT n;

Filter with comparison operators, AND/OR/NOT, BETWEEN, IN, LIKE ('A%' starts with A) and IS NULL (never = NULL). Use DISTINCT to remove duplicate rows and aliases (AS) to rename columns.`,
        exercises: [
          "List employees in the 'Sales' department earning more than 50,000, highest first.",
          "Find customers whose name starts with 'R' and who live in Pune or Mumbai.",
        ],
      },
      {
        title: "Aggregate Functions and GROUP BY",
        notes: `Aggregates summarise rows: COUNT, SUM, AVG, MIN and MAX. GROUP BY produces one row per group; every selected column must be grouped or aggregated.

WHERE filters rows before grouping; HAVING filters groups after aggregation. Logical order: FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT.`,
        exercises: [
          "Count employees and the average salary per department.",
          "List departments with more than 5 employees.",
        ],
      },
      {
        title: "Joins",
        notes: `INNER JOIN keeps only matching rows. LEFT JOIN keeps every row of the left table, with NULLs where there is no match, which is useful to find 'customers with no orders' (WHERE o.id IS NULL). A self join relates rows of the same table, for example employees and their managers.

Always join on keys and qualify column names with table aliases.`,
        exercises: [
          "Show each order with its customer name.",
          "List customers who have never placed an order.",
          "Print each employee with their manager's name using a self join.",
        ],
      },
      {
        title: "Subqueries and Window Functions",
        notes: `A subquery is a query inside another: WHERE salary > (SELECT AVG(salary) FROM employees). Correlated subqueries reference the outer row and run per row.

Window functions compute across related rows without collapsing them: ROW_NUMBER(), RANK(), DENSE_RANK(), and SUM(...) OVER (PARTITION BY dept ORDER BY date) for running totals. They are the cleanest way to solve 'Nth highest' and 'top N per group' problems.`,
        exercises: [
          "Find the second highest salary in two different ways.",
          "Find the top 2 earners in each department with DENSE_RANK.",
          "Compute a running total of daily sales.",
        ],
      },
    ],
  },
];

module.exports = { paths };
