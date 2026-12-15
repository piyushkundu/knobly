import CourseQuiz from '@/components/style-course/CourseQuiz';

const questions = [
    { question: 'Which keyword prevents reassignment?', options: ['var','const','let','return'], correctAnswer: 1, explanation: 'A const binding cannot be reassigned. An object stored in it can still change.' },
    { question: 'Which variable name is valid?', options: ['123username','first-name','class','$price'], correctAnswer: 3, explanation: 'A name can start with a dollar sign. A leading digit, a hyphen or the reserved word class makes the other choices invalid.' },
    { question: 'Which name uses camelCase?', options: ['firstName','first_name','FirstName','FIRST_NAME'], correctAnswer: 0, explanation: 'In lower camelCase, the first word starts in lowercase and each following word starts with a capital letter.' },
    { question: 'What is 17 % 5?', options: ['3','3.4','2','5'], correctAnswer: 2, explanation: 'Five goes into seventeen three times, leaving two.' },
    { question: 'What does 5 === "5" return?', options: ['true','false','5','undefined'], correctAnswer: 1, explanation: 'Strict equality compares types as well as values. The second value is a string.' },
    { question: 'What is the value of true && false || true?', options: ['true','false','null','0'], correctAnswer: 0, explanation: 'The AND expression yields false. The final OR expression then yields true.' },
    { question: 'What does a prompt return when you choose Cancel?', options: ['false','0','An empty string','null'], correctAnswer: 3, explanation: 'Cancel returns null. Submitting a blank field returns an empty string.' },
    { question: 'How many times does the loop body run in let i = 0; while (i < 5) { i++; }?', options: ['4','6','5','0'], correctAnswer: 2, explanation: 'The loop starts with 0, 1, 2, 3 and 4. It stops when i reaches 5.' },
    { question: 'Which statement exits a switch after a matching case?', options: ['continue','break','case','default'], correctAnswer: 1, explanation: 'break exits the switch. Without it, execution may continue into the following case.' },
    { question: 'What does Math.ceil(7.3) return?', options: ['7','7.3','0.3','8'], correctAnswer: 3, explanation: 'ceil rounds up to the nearest integer. Math.floor(7.3) would give 7.' },
    { question: 'What does "JavaScript".substring(0, 4) return?', options: ['Java','JavaS','Script','ava'], correctAnswer: 0, explanation: 'The start index is included and the end index is excluded.' },
    { question: 'Which handler runs when an input loses focus?', options: ['onclick','onfocus','onblur','onload'], correctAnswer: 2, explanation: 'onblur runs when focus leaves the input. onfocus runs when focus enters it.' },
];

export default function Quiz() {
    return <CourseQuiz course="javascript" questions={questions}/>;
}
