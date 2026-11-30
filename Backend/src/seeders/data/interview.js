// 11 interview categories with real questions and concise model answers.

const categories = [
  { slug: "html", categoryName: "HTML" },
  { slug: "css", categoryName: "CSS" },
  { slug: "javascript", categoryName: "JavaScript" },
  { slug: "react-js", categoryName: "React.js" },
  { slug: "node-js", categoryName: "Node.js" },
  { slug: "express-js", categoryName: "Express.js" },
  { slug: "mongodb", categoryName: "MongoDB" },
  { slug: "sql", categoryName: "SQL" },
  { slug: "mern-stack", categoryName: "MERN Stack" },
  { slug: "hr-interview", categoryName: "HR Interview" },
  { slug: "technical-interview", categoryName: "Technical Interview" },
];

const questions = {
  html: [
    {
      question: "What is semantic HTML and why does it matter?",
      difficulty: "Easy",
      answer: "Semantic HTML uses elements that describe their meaning, such as <header>, <nav>, <main>, <article>, <section> and <footer>, instead of generic <div>s. It helps screen readers and other assistive technology navigate the page, improves SEO because crawlers understand the structure, and makes code easier to maintain.",
    },
    {
      question: "What is the difference between block and inline elements?",
      difficulty: "Easy",
      answer: "Block elements (div, p, h1, section) start on a new line and take the full available width; width/height and vertical margins apply. Inline elements (span, a, strong) flow within text, only take the width of their content and ignore width/height. inline-block flows inline but respects width and height.",
    },
    {
      question: "What do the async and defer attributes on a script tag do?",
      difficulty: "Medium",
      answer: "Both download the script without blocking HTML parsing. async executes as soon as the file arrives, in any order, and can interrupt parsing, which suits independent scripts such as analytics. defer executes only after parsing is complete and in document order, which suits scripts that need the DOM or depend on each other.",
    },
    {
      question: "How do you make a form accessible?",
      difficulty: "Medium",
      answer: "Give every input a <label> linked with for/id, use the correct input types (email, tel, number), group related controls with <fieldset> and <legend>, mark required fields with the required attribute, show errors in text linked through aria-describedby, and make sure the whole form can be used with the keyboard.",
    },
  ],
  css: [
    {
      question: "Explain the CSS box model.",
      difficulty: "Easy",
      answer: "Every element is a box made of content, padding, border and margin, from the inside out. With the default box-sizing: content-box, width covers only the content, so padding and border are added on top. With box-sizing: border-box, width includes padding and border, which makes layouts easier to reason about.",
    },
    {
      question: "How is CSS specificity calculated?",
      difficulty: "Medium",
      answer: "Specificity is compared as (inline styles, IDs, classes/attributes/pseudo-classes, elements/pseudo-elements). A selector with more IDs wins regardless of how many classes the other has. If specificity is equal, the rule declared later wins. !important overrides normal declarations and should be used sparingly.",
    },
    {
      question: "When would you use Flexbox versus CSS Grid?",
      difficulty: "Medium",
      answer: "Flexbox is one-dimensional: it lays items out along a row or a column, which is ideal for navbars, toolbars and centring. Grid is two-dimensional: it controls rows and columns together, which is ideal for page layouts and card grids. They are often combined, with Grid for the page and Flexbox inside components.",
    },
    {
      question: "What is the difference between position relative, absolute, fixed and sticky?",
      difficulty: "Medium",
      answer: "relative offsets an element from its normal position and keeps its space in the flow. absolute removes it from the flow and positions it against the nearest positioned ancestor. fixed positions it against the viewport so it stays put while scrolling. sticky behaves like relative until a scroll threshold is reached, then sticks like fixed inside its container.",
    },
  ],
  javascript: [
    {
      question: "What is the difference between var, let and const?",
      difficulty: "Easy",
      answer: "var is function-scoped, hoisted and initialised to undefined, and can be redeclared. let and const are block-scoped and sit in the temporal dead zone until their declaration runs. let can be reassigned; const cannot be reassigned, although an object or array it holds can still be mutated.",
    },
    {
      question: "What is a closure? Give a practical use.",
      difficulty: "Medium",
      answer: "A closure is a function bundled with the variables of the scope in which it was created, so it can still access them after that outer function has returned. Common uses are private state (a counter factory), function factories, memoisation and event handlers that remember configuration.",
    },
    {
      question: "Explain the event loop.",
      difficulty: "Hard",
      answer: "JavaScript runs on one thread with a call stack. Async work (timers, I/O, fetch) is handled by the environment, and its callbacks are queued. After each task the engine drains the microtask queue (resolved promises, queueMicrotask) before taking the next macrotask (setTimeout, I/O). That is why a promise callback runs before a setTimeout(0).",
    },
    {
      question: "What is the difference between == and ===?",
      difficulty: "Easy",
      answer: "== compares after type coercion, so '1' == 1 and null == undefined are true. === compares value and type without coercion. Prefer === to avoid surprising results.",
    },
  ],
  "react-js": [
    {
      question: "What is the virtual DOM and how does reconciliation work?",
      difficulty: "Medium",
      answer: "React keeps a lightweight tree describing the UI. When state changes it renders a new tree, diffs it against the previous one and applies only the minimal changes to the real DOM. Elements of a different type are replaced; lists are matched by key, which is why stable unique keys matter.",
    },
    {
      question: "Explain useEffect and its dependency array.",
      difficulty: "Medium",
      answer: "useEffect runs side effects after render. With no array it runs after every render; with [] it runs once after mount; with [a, b] it runs whenever a or b change. The function it returns is a cleanup that runs before the next effect and on unmount, which is used to unsubscribe or cancel requests.",
    },
    {
      question: "What is the difference between props and state?",
      difficulty: "Easy",
      answer: "Props are inputs passed from the parent; they are read-only inside the component. State is data owned by the component and updated with setState/useState, which triggers a re-render. Data flows down through props, and changes flow back up through callbacks.",
    },
    {
      question: "How do you prevent unnecessary re-renders?",
      difficulty: "Hard",
      answer: "Keep state as local as possible, wrap pure components in React.memo, keep props stable with useCallback/useMemo, avoid creating new objects inline for memoised children, split large contexts, and virtualise long lists. Measure with the React Profiler before optimising.",
    },
  ],
  "node-js": [
    {
      question: "What is Node.js and why is it good for I/O-heavy applications?",
      difficulty: "Easy",
      answer: "Node.js is a JavaScript runtime built on V8. It uses an event-driven, non-blocking I/O model: while waiting for the disk or network, the single main thread keeps serving other requests. That makes it efficient for APIs, real-time apps and streaming, but CPU-heavy work should go to worker threads or another service.",
    },
    {
      question: "What is the difference between process.nextTick, setImmediate and setTimeout?",
      difficulty: "Hard",
      answer: "process.nextTick callbacks run immediately after the current operation, before other microtasks and the next event-loop phase. setTimeout(fn, 0) runs in the timers phase. setImmediate runs in the check phase, right after I/O polling. Inside an I/O callback, setImmediate always runs before setTimeout(0).",
    },
    {
      question: "What are streams in Node.js?",
      difficulty: "Medium",
      answer: "Streams process data in chunks instead of loading it all into memory. There are Readable, Writable, Duplex and Transform streams. They let you pipe a large file to an HTTP response or compress on the fly with low memory use, and they handle backpressure automatically through pipe/pipeline.",
    },
  ],
  "express-js": [
    {
      question: "What is middleware in Express?",
      difficulty: "Easy",
      answer: "Middleware is a function (req, res, next) that runs during the request pipeline. It can read or modify req/res, end the response, or call next() to pass control on. Examples are express.json(), CORS, authentication, logging and error handlers, which take four arguments (err, req, res, next).",
    },
    {
      question: "How do you handle errors centrally in an Express app?",
      difficulty: "Medium",
      answer: "Throw or call next(err) from route handlers (Express 5 also forwards rejected promises), then register a single error-handling middleware last. It maps known errors such as validation, cast or duplicate-key errors to status codes and returns a consistent JSON shape without leaking stack traces in production.",
    },
    {
      question: "How would you structure a REST API in Express?",
      difficulty: "Medium",
      answer: "Split it into routes (URL + middleware), controllers (request handling), models (Mongoose schemas) and middleware (auth, roles, errors). Keep app.js free of listen() so it can be tested with Supertest, put configuration in environment variables, and use consistent response envelopes and HTTP status codes.",
    },
  ],
  mongodb: [
    {
      question: "What is the difference between SQL and NoSQL databases like MongoDB?",
      difficulty: "Easy",
      answer: "SQL databases store rows in tables with a fixed schema and use joins. MongoDB stores flexible JSON-like documents in collections, so related data can be embedded and read in one query. MongoDB scales horizontally with sharding; SQL is strong for complex joins and strict transactional integrity, although MongoDB now supports multi-document transactions too.",
    },
    {
      question: "What are indexes and how do they affect performance?",
      difficulty: "Medium",
      answer: "An index is a sorted B-tree over one or more fields, so queries can find matching documents without a full collection scan. Indexes speed up reads and sorts but cost storage and slow down writes. Use explain() to check whether a query uses an index, and use compound indexes that follow the equality, sort, range rule.",
    },
    {
      question: "Explain the aggregation pipeline.",
      difficulty: "Medium",
      answer: "An aggregation is an array of stages that transform documents in sequence: $match filters, $group aggregates, $project reshapes, $sort/$limit order and trim, $lookup joins another collection, and $unwind flattens arrays. Put $match early so it can use indexes and reduce the work for later stages.",
    },
    {
      question: "When should you embed documents versus reference them?",
      difficulty: "Hard",
      answer: "Embed when the data is read together, belongs to one parent and is bounded in size (an address on a user). Reference when the data is shared, grows without bound, or is queried independently (orders of a user, comments on a post). Keep the 16 MB document limit and your access patterns in mind.",
    },
  ],
  sql: [
    {
      question: "What are the different types of JOIN?",
      difficulty: "Easy",
      answer: "INNER JOIN returns rows that match in both tables. LEFT JOIN returns every row from the left table plus matches (NULL where there are none). RIGHT JOIN is the mirror image. FULL OUTER JOIN returns all rows from both. CROSS JOIN returns the Cartesian product.",
    },
    {
      question: "What is normalization? Explain 1NF, 2NF and 3NF.",
      difficulty: "Medium",
      answer: "Normalization organises tables to reduce redundancy. 1NF: atomic values and no repeating groups. 2NF: 1NF and every non-key column depends on the whole primary key (no partial dependency). 3NF: 2NF and no transitive dependency, so non-key columns depend only on the key.",
    },
    {
      question: "What is the difference between WHERE and HAVING?",
      difficulty: "Easy",
      answer: "WHERE filters individual rows before grouping and cannot use aggregate functions. HAVING filters groups after GROUP BY and can use aggregates, for example HAVING COUNT(*) > 5.",
    },
    {
      question: "Write a query to find the second highest salary.",
      difficulty: "Medium",
      answer: "SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees); An alternative is DENSE_RANK() OVER (ORDER BY salary DESC) and filtering for rank = 2, which also handles ties and generalises to the Nth highest.",
    },
  ],
  "mern-stack": [
    {
      question: "Describe the request flow in a MERN application.",
      difficulty: "Easy",
      answer: "The React client calls the Express API over HTTP (for example with axios and a JWT header). Express runs middleware (CORS, JSON parsing, auth), a controller queries MongoDB through Mongoose, and the API returns JSON. React stores the result in state and re-renders the UI.",
    },
    {
      question: "How do you implement JWT authentication in MERN?",
      difficulty: "Medium",
      answer: "On login the server checks the bcrypt-hashed password and signs a JWT containing the user id and role. The client stores the token and sends it as Authorization: Bearer <token>. Auth middleware verifies it and loads the user; role middleware restricts routes. On the client, a 401 interceptor logs the user out.",
    },
    {
      question: "How would you deploy a MERN app?",
      difficulty: "Medium",
      answer: "Build the React app (vite build) and host the static files on a CDN or static host. Deploy the Express API to a Node host with environment variables for MONGO_URI, JWT_SECRET and CLIENT_URL, use MongoDB Atlas for the database, configure CORS for the frontend origin, and serve everything over HTTPS.",
    },
  ],
  "hr-interview": [
    {
      question: "Tell me about yourself.",
      difficulty: "Easy",
      answer: "Give a 60–90 second present-past-future story: who you are now (degree, focus area), two or three relevant highlights (a project, an internship, an achievement with a measurable result), and why this role fits your next step. Keep it professional and tailored to the job description.",
    },
    {
      question: "What are your strengths and weaknesses?",
      difficulty: "Easy",
      answer: "Pick a strength relevant to the role and back it with an example, such as 'I learn quickly: I picked up React in two weeks to ship our college fest site'. For a weakness, choose a real but non-critical one and show what you are doing about it, such as 'I used to over-polish, so I now time-box tasks and ask for early feedback'.",
    },
    {
      question: "Why should we hire you?",
      difficulty: "Medium",
      answer: "Connect the company's needs to your evidence: the skills they asked for, a project that proves them, and your attitude (ownership, eagerness to learn). End with how you will add value in the first few months. Avoid generic claims without examples.",
    },
    {
      question: "Describe a time you handled a conflict in a team.",
      difficulty: "Medium",
      answer: "Use the STAR method. Situation: a disagreement over the tech stack in a group project. Task: deliver on time. Action: you set up a short meeting, listed the trade-offs and agreed on a quick prototype to decide. Result: the team chose an option together and shipped a week early. Focus on listening and the outcome.",
    },
  ],
  "technical-interview": [
    {
      question: "What is the difference between a process and a thread?",
      difficulty: "Medium",
      answer: "A process is an independent program in execution with its own memory space. Threads live inside a process and share its memory but have their own stack and registers. Threads are cheaper to create and switch between, but shared memory needs synchronisation (locks) to avoid race conditions.",
    },
    {
      question: "Explain the four pillars of OOP.",
      difficulty: "Easy",
      answer: "Encapsulation bundles data with the methods that operate on it and hides internals. Abstraction exposes only essential behaviour. Inheritance lets a class reuse and extend another class. Polymorphism lets the same interface behave differently, through method overriding (runtime) or overloading (compile time).",
    },
    {
      question: "What happens when you type a URL into the browser?",
      difficulty: "Hard",
      answer: "The browser parses the URL, checks caches, and resolves the domain through DNS. It opens a TCP connection plus a TLS handshake for HTTPS and sends an HTTP request. The server responds with HTML, and the browser parses it, fetches CSS/JS/images, builds the DOM and CSSOM, runs JavaScript, lays out the page and paints it.",
    },
    {
      question: "What is Big-O notation? Compare O(n log n) and O(n^2).",
      difficulty: "Easy",
      answer: "Big-O describes how running time or memory grows with input size in the worst case, ignoring constants. For n = 1,000,000, n log n is about 20 million operations while n^2 is a trillion, which is why merge sort scales and bubble sort does not.",
    },
  ],
};

module.exports = { categories, questions };
