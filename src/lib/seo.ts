import type { Metadata } from 'next';

export const origin = 'https://www.knoblyweb.in';
export const siteName = 'Knobly Web';
export const absolute = (path: string) => new URL(path, origin).href;

// Only canonical, public pages belong here. Lessons and tasks come from their catalogues.
export const publicPages = {
    '/': [
        "NIELIT O Level & CCC Notes, Mock Tests and Coding Labs",
        "Study IT Tools, Web Design, Python and IoT for NIELIT O Level and CCC. Read notes in Hindi and English, try MCQs and run code in your browser.",
    ],
    '/ai': [
        "AI Tools for Students and Developers",
        "Browse AI tools for research, writing, coding and creative work. Filter by subject and find a tool for your next study or programming task.",
    ],
    '/c-lab': [
        "Online C Compiler and Practice Lab",
        "Write and run C programs in the browser. Test input and output, revisit earlier attempts and get help understanding compiler errors.",
    ],
    '/ccc': [
        "NIELIT CCC Computer Course and Exam Practice",
        "Start the Course on Computer Concepts with chapter notes, computer basics and practice tests for the NIELIT CCC exam.",
    ],
    '/ccc/chapter-1': [
        "Introduction to Computers | CCC Chapter 1",
        "Learn the parts of a computer, types of hardware and software, input and output devices and basic computing terms for the CCC exam.",
    ],
    '/ccc/tests': [
        "CCC Mock Tests and Chapter Tests",
        "Choose a chapter test or a full mock test to practise multiple-choice questions for the NIELIT Course on Computer Concepts.",
    ],
    '/cybersecurity': [
        "Cyber Security and Online Safety Basics",
        "Explore cyber threats, common scams and ways to protect personal information, devices and online accounts.",
    ],
    '/html': [
        "HTML Tutorial with Examples and Practice Tasks",
        "Learn HTML from the first tag to complete pages. Explore elements, attributes, lists, tables and forms, then practise in the web compiler.",
    ],
    '/html/compiler': [
        "Online HTML, CSS and JavaScript Compiler",
        "Edit HTML, CSS and JavaScript together. Check your page in a live preview, inspect console output and debug frontend code online.",
    ],
    '/html/elements': [
        "HTML Tags, Elements and Attributes with Examples",
        "Find HTML examples for headings, links, images, lists, tables, forms and semantic tags. Practise each group of elements with a page-building task.",
    ],
    '/html/intro': [
        "Introduction to HTML in Hindi and English",
        "Build your first HTML document. Learn how the doctype, head, title and body work, with short examples in Hindi and English.",
    ],
    '/html/notes': [
        "HTML Handwritten Notes for O Level Web Design",
        "Review handwritten HTML notes for NIELIT O Level M2-R5 and revisit tags, attributes and document structure before your practical exam.",
    ],
    '/html/tasks': [
        "HTML Practical Questions and Website Tasks",
        "Work through HTML assignments on profiles, lists, tables, forms and layouts. Open an available task to compare your page with the target.",
    ],
    '/iot': [
        "IoT and Its Applications | O Level M4-R5",
        "Study the Internet of Things for NIELIT O Level. Explore connected devices, sensors, Arduino applications, security and soft skills.",
    ],
    '/iot/applications': [
        "Building IoT Applications with Arduino",
        "Learn the Arduino IDE, board features and programming basics. Follow examples of using sensors and outputs to build IoT applications.",
    ],
    '/iot/introduction': [
        "Introduction to the Internet of Things",
        "Understand what IoT means, how connected devices collect and exchange data and where IoT systems are used in everyday life.",
    ],
    '/iot/notes': [
        "IoT Handwritten Notes for O Level M4-R5",
        "Revise Internet of Things concepts with chapter-wise handwritten notes on devices, communication and applications for the M4-R5 exam.",
    ],
    '/iot/security': [
        "IoT Security and the Future of Connected Devices",
        "Review privacy risks, security challenges and safeguards for connected devices, along with emerging uses of IoT.",
    ],
    '/iot/sensors': [
        "IoT Sensors, Actuators and Microcontrollers",
        "Compare sensors and actuators, learn how microcontrollers process signals and see how physical inputs produce actions in IoT systems.",
    ],
    '/iot/soft-skills': [
        "Soft Skills and Personality Development | O Level",
        "Prepare for the soft skills section of M4-R5 with notes on communication, teamwork and personality development.",
    ],
    '/iot/things-connections': [
        "Things and Connections in IoT",
        "Explore how devices connect in an IoT network. Study communication methods, protocols and the movement of data between things.",
    ],
    '/it-tools': [
        "IT Tools and Network Basics | O Level M1-R5",
        "Explore the NIELIT O Level IT Tools and Network Basics syllabus, computer fundamentals, chapter material and handwritten notes.",
    ],
    '/mcq': [
        "Computer MCQ Practice for O Level and CCC",
        "Practise questions on computer hardware, software, number systems and office tools. Check answers and read explanations for exam revision.",
    ],
    '/notes': [
        "IT Tools and Network Basics Handwritten Notes",
        "Read chapter-wise handwritten notes for IT Tools and Network Basics and review computer concepts for NIELIT O Level M1-R5.",
    ],
    '/olevel/resources': [
        "O Level Study Links | Previous Papers and MCQs",
        "Find NIELIT O Level previous year papers for all four modules, plus mock tests and practice questions for IT Tools and Web Design.",
    ],
    '/olevel/chapter-1': [
        "Introduction to Computers | O Level IT Tools",
        "Study computer fundamentals for M1-R5 Chapter 1. Review computer generations, components, memory and examples of hardware and software.",
    ],
    '/python': [
        "Python Programming Course | O Level M3-R5",
        "Learn Python for NIELIT O Level with lessons on control flow, collections, functions, files and NumPy. Try programs and revise with notes.",
    ],
    '/python-lab': [
        "Online Python Compiler and Code Editor",
        "Run Python programs in your browser, check the output, save code and get help with errors while practising programming exercises.",
    ],
    '/python/control-statements': [
        "Python Control Statements, Conditions and Loops",
        "Trace if, elif and else decisions, compare for and while loops and practise break and continue with Python examples and questions.",
    ],
    '/python/dictionary': [
        "Python Dictionaries and Key-Value Pairs",
        "Create a dictionary, read and update values, loop over items and practise common Python dictionary methods with examples.",
    ],
    '/python/file-processing': [
        "Python File Handling and Processing",
        "Learn how to open, read, write and close files in Python. Compare file modes and practise working with stored data.",
    ],
    '/python/functions': [
        "User-Defined Functions in Python",
        "Write Python functions with def, pass arguments and use return values. Follow examples and practise breaking programs into smaller parts.",
    ],
    '/python/fundamentals': [
        "Python Fundamentals for Beginners",
        "Start with Python syntax, variables, data types, expressions and input and output. Review examples and questions for O Level M3-R5.",
    ],
    '/python/handwritten-notes': [
        "Python Handwritten Notes for O Level M3-R5",
        "Read handwritten Python programming notes by chapter. Review syntax, examples and key concepts before the M3-R5 practical and theory exams.",
    ],
    '/python/library-functions': [
        "Python Library and Built-in Functions",
        "Study common Python functions and modules, see what arguments they accept and compare their results with worked examples.",
    ],
    '/python/lists': [
        "Python Lists, Slicing and List Methods",
        "Create and change Python lists. Practise indexing, slicing, adding, deleting and sorting elements with examples and MCQs.",
    ],
    '/python/numpy': [
        "NumPy Arrays and Operations in Python",
        "Create NumPy arrays, inspect dimensions and practise indexing, slicing and array calculations for O Level Python.",
    ],
    '/python/scope-module': [
        "Python Variable Scope and Modules",
        "Compare local and global variables, understand where names are available and learn how to import modules in Python.",
    ],
    '/python/tuples': [
        "Python Tuples, Indexing and Unpacking",
        "Create, access and unpack Python tuples. Explore immutability, tuple methods and the difference between tuples and lists.",
    ],
    '/shortcuts': [
        "Computer Keyboard Shortcuts for Exam Revision",
        "Find keyboard shortcuts by application or action. Revise common commands for computer practicals and NIELIT exam questions.",
    ],
    '/syllabus': [
        "NIELIT O Level Syllabus by Module",
        "Plan your O Level study with a module-wise guide to IT Tools, Web Design, Python Programming and the Internet of Things.",
    ],
    '/tech-news': [
        "Top 10 News Stories in Hindi and English",
        "Read short news summaries in Hindi and English covering technology, India, world events and sports.",
    ],
    '/terminal': [
        "Online Ubuntu Terminal Simulator",
        "Practise Linux commands in a simulated Ubuntu terminal. Try navigating directories and working with files in a browser-based shell.",
    ],
    '/typing': [
        "Typing Practice, Speed Tests and Keyboard Lessons",
        "Practise touch typing with guided finger positions and keyboard exercises. Track words per minute and accuracy as you progress.",
    ],
    '/web-design': [
        "Web Design and Publishing | O Level M2-R5",
        "Study HTML, CSS, W3.CSS, JavaScript, AngularJS, Photoshop and Web Publishing for NIELIT O Level Web Design and Publishing.",
    ],
    '/web-design/photoshop': [
        "Photoshop & Photo Editor Notes in Hindi | O Level M2-R5.1",
        "Practise photo editing with sliders and layers. Revise Photoshop tools, colour modes, Windows shortcuts and O Level MCQs with explanations in Hindi.",
    ],
    '/web-design/web-publishing': [
        "Web Publishing Notes in Hindi | O Level M2-R5.1",
        "Learn domain registration, web hosting, CGI, HTTP and search engines in Hindi with a step-by-step website demo, revision questions and two practice tests.",
    ],
    '/web-design/angularjs': [
        "AngularJS Introduction in Hindi | O Level M2-R5.1",
        "Revise AngularJS expressions, modules, ng-app, ng-model and ng-bind in Hindi. Try a name binding example and copy your first HTML program.",
    ],
    '/web-design/css': [
        "CSS Course with Live Examples and Practical Tasks",
        "Learn selectors, the box model, Flexbox, Grid and responsive design with visual CSS lessons, handwritten notes and coding exercises.",
    ],
    '/web-design/css/compiler': [
        "Online CSS Editor with HTML Preview",
        "Try CSS rules alongside HTML. Edit selectors, colours, borders and layouts and see the effect on a live web page.",
    ],
    '/web-design/css/notes': [
        "CSS Chapter 4 Handwritten Notes",
        "Open the Chapter 4 CSS notes PDF for O Level Web Design and continue revising with illustrated lessons and editable examples.",
    ],
    '/web-design/css/quiz': [
        "CSS Quiz and Multiple-Choice Questions",
        "Test your knowledge of CSS syntax, selectors, styling and layout. Check the explanations and revisit concepts that need more practice.",
    ],
    '/web-design/css/tasks': [
        "CSS Practical Tasks and Layout Exercises",
        "Practise CSS by recreating reference designs. Review the skills and steps for each assignment and open available tasks in the editor.",
    ],
    '/web-design/javascript': [
        "JavaScript Course with Hindi Notes and Examples",
        "Learn variables, operators, conditions, loops, functions and the DOM through interactive JavaScript examples, Hindi notes and practical questions.",
    ],
    '/web-design/javascript/compiler': [
        "Online JavaScript Editor and Console",
        "Edit and run JavaScript examples in your browser. Experiment with variables, conditions, loops and functions and check the console output.",
    ],
    '/web-design/javascript/notes': [
        "JavaScript Revision Notes in Hindi",
        "Revise JavaScript with short Hindi notes for each chapter. Open a topic to study the explanation and try the code.",
    ],
    '/web-design/javascript/quiz': [
        "JavaScript Quiz with Answer Explanations",
        "Practise JavaScript MCQs, check each answer and review explanations for variables, operators, control flow and other core concepts.",
    ],
    '/web-design/javascript/tasks': [
        "JavaScript Practice Questions in Hindi and English",
        "Solve bilingual JavaScript exercises on variables, arithmetic, if-else and simple ternary operators. Run your answers in the online editor.",
    ],
    '/web-design/w3css': [
        "W3.CSS Tutorial and Responsive Design Practice",
        "Build pages with W3.CSS classes. Explore colours, panels, buttons, cards and responsive grids with examples and practice projects.",
    ],
    '/web-design/w3css/compiler': [
        "W3.CSS Online Editor and Live Preview",
        "Try W3.CSS classes with the framework already loaded. Edit HTML to compare colours, spacing, panels and responsive layouts.",
    ],
    '/web-design/w3css/quiz': [
        "W3.CSS Framework Quiz and MCQs",
        "Check your understanding of W3.CSS utility classes, layout and components with multiple-choice questions and explanations.",
    ],
    '/web-design/w3css/tasks': [
        "W3.CSS Practical Projects and Exercises",
        "Build a school notice board and other layouts using W3.CSS. Follow each checklist, edit your code and compare it with the reference.",
    ],
} as const;

const excluded = {
    '/admin': [
        "Admin sign-in",
        "Sign in to manage Knobly learning resources.",
    ],
    '/superadmin': [
        "Super admin",
        "Manage Knobly users, tests and platform settings.",
    ],
    '/dashboard': [
        "Student dashboard",
        "View your tests, scores, leaderboard and study progress.",
    ],
    '/practice': [
        "Personal practice",
        "Continue your personalised questions and daily revision.",
    ],
    '/verify-email': [
        "Verify your email",
        "Confirm the email address for your Knobly account.",
    ],
    '/reset-password': [
        "Reset your password",
        "Set a new password for your Knobly account.",
    ],
    '/ai/topic/[slug]': [
        "AI topic explainer",
        "Read your generated explanation, examples and key points.",
    ],
    '/review/[id]': [
        "Review your test",
        "Review your answers, explanations and test results.",
    ],
    '/test/[id]': [
        "Test workspace",
        "Complete your selected assessment on Knobly.",
    ],
    '/web-design/w3css/notes': [
        "W3.CSS notes in preparation",
        "Continue with the illustrated W3.CSS lessons while handwritten notes are prepared.",
    ],
    '/exam-screens-preview': [
        "Exam screen preview",
        "Preview the exam entry, question and result screens.",
    ],
    '/test-preview': [
        "Test interface preview",
        "Review the local test interface and navigation.",
    ],
    '/review-preview': [
        "Review screen preview",
        "Preview the layout of test answers and feedback.",
    ],
} as const;

export function pageMetadata(path: string | null, heading: string, description: string): Metadata {
    const title = `${heading} | ${siteName}`;
    const url = path ? absolute(path) : undefined;
    const image = absolute('/og-image.png');
    return {
        title: { absolute: title },
        description,
        alternates: url ? { canonical: url } : null,
        robots: url
            ? { index: true, follow: true, 'max-image-preview': 'large' }
            : { index: false, follow: false },
        openGraph: {
            type: 'website', siteName, locale: 'en_IN', title, description, url,
            images: [{ url: image, alt: siteName }],
        },
        twitter: { card: 'summary_large_image', title, description, images: [image] },
    };
}

export function metadataFor(path: keyof typeof publicPages | keyof typeof excluded | '/web-compiler') {
    // Both URLs mount the same WebLab.
    if (path === '/web-compiler') path = '/html/compiler';
    if (path in excluded) {
        const [title, description] = excluded[path as keyof typeof excluded];
        return pageMetadata(null, title, description);
    }
    const [title, description] = publicPages[path as keyof typeof publicPages];
    return pageMetadata(path, title, description);
}
