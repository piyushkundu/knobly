import CourseQuiz from '@/components/style-course/CourseQuiz';

const questions = [
    {
        question: 'Which keyword prevents reassignment?',
        questionHi: 'किस कीवर्ड से घोषित वेरिएबल को दोबारा कोई दूसरा मान नहीं दिया जा सकता?',
        options: ['var','const','let','return'], correctAnswer: 1,
        explanation: 'A const binding cannot be reassigned. An object stored in it can still change.',
        explanationHi: 'const से घोषित वेरिएबल को नया मान नहीं दे सकते। यदि उसमें कोई ऑब्जेक्ट है तो उसकी प्रॉपर्टी बदल सकती हैं।',
    },
    {
        question: 'Which variable name is valid?',
        questionHi: 'कौन-सा वेरिएबल नाम मान्य है?',
        options: ['123username','first-name','class','$price'], correctAnswer: 3,
        explanation: 'A name can start with a dollar sign. A leading digit, a hyphen or the reserved word class makes the other choices invalid.',
        explanationHi: 'नाम डॉलर चिह्न से शुरू हो सकता है। अंक से शुरुआत, बीच में हाइफ़न और आरक्षित शब्द class के कारण बाकी नाम अमान्य हैं।',
    },
    {
        question: 'Which name uses camelCase?',
        questionHi: 'कौन-सा नाम camelCase शैली में लिखा गया है?',
        options: ['firstName','first_name','FirstName','FIRST_NAME'], correctAnswer: 0,
        explanation: 'In lower camelCase, the first word starts in lowercase and each following word starts with a capital letter.',
        explanationHi: 'पहला शब्द छोटे अक्षर से और उसके बाद का हर शब्द बड़े अक्षर से शुरू होता है।',
    },
    {
        question: 'What is 17 % 5?',
        questionHi: '17 % 5 का परिणाम क्या है?',
        options: ['3','3.4','2','5'], correctAnswer: 2,
        explanation: 'Five goes into seventeen three times, leaving two.',
        explanationHi: '17 को 5 से भाग देने पर भागफल 3 और शेषफल 2 आता है। % शेषफल देता है।',
    },
    {
        question: 'What does 5 === "5" return?',
        questionHi: '5 === "5" का परिणाम क्या है?',
        options: ['true','false','5','undefined'], correctAnswer: 1,
        explanation: 'Strict equality compares types as well as values. The second value is a string.',
        explanationHi: '=== मान और डेटा का प्रकार दोनों जाँचता है। यहाँ पहला मान संख्या है और दूसरा स्ट्रिंग है।',
    },
    {
        question: 'What is the value of true && false || true?',
        questionHi: 'true && false || true का मान क्या है?',
        options: ['true','false','null','0'], correctAnswer: 0,
        explanation: 'The AND expression yields false. The final OR expression then yields true.',
        explanationHi: 'पहले true && false का मान false आता है। फिर false || true का मान true आता है।',
    },
    {
        question: 'What does a prompt return when you choose Cancel?',
        questionHi: 'prompt में Cancel दबाने पर क्या वापस मिलता है?',
        options: ['false','0','An empty string (खाली स्ट्रिंग)','null'], correctAnswer: 3,
        explanation: 'Cancel returns null. Submitting a blank field returns an empty string.',
        explanationHi: 'Cancel दबाने पर null मिलता है। खाली फ़ील्ड के साथ OK दबाने पर खाली स्ट्रिंग मिलती है।',
    },
    {
        question: 'How many times does the loop body run in let i = 0; while (i < 5) { i++; }?',
        questionHi: 'let i = 0; while (i < 5) { i++; } में लूप कितनी बार चलेगा?',
        options: ['4','6','5','0'], correctAnswer: 2,
        explanation: 'The loop starts with 0, 1, 2, 3 and 4. It stops when i reaches 5.',
        explanationHi: 'लूप तब चलता है जब i का मान 0, 1, 2, 3 और 4 है। 5 होते ही लूप रुक जाता है।',
    },
    {
        question: 'Which statement exits a switch after a matching case?',
        questionHi: 'सही case मिलने के बाद कौन-सा स्टेटमेंट switch से बाहर निकालता है?',
        options: ['continue','break','case','default'], correctAnswer: 1,
        explanation: 'break exits the switch. Without it, execution may continue into the following case.',
        explanationHi: 'break का प्रयोग करने पर प्रोग्राम switch से बाहर आ जाता है। इसके बिना अगला case भी चल सकता है।',
    },
    {
        question: 'What does Math.ceil(7.3) return?',
        questionHi: 'Math.ceil(7.3) का परिणाम क्या है?',
        options: ['7','7.3','0.3','8'], correctAnswer: 3,
        explanation: 'ceil rounds up to the nearest integer. Math.floor(7.3) would give 7.',
        explanationHi: 'ceil अगली बड़ी पूर्ण संख्या 8 देता है। इसी मान पर Math.floor(7.3) का परिणाम 7 होगा।',
    },
    {
        question: 'What does "JavaScript".substring(0, 4) return?',
        questionHi: '"JavaScript".substring(0, 4) का परिणाम क्या है?',
        options: ['Java','JavaS','Script','ava'], correctAnswer: 0,
        explanation: 'The start index is included and the end index is excluded.',
        explanationHi: 'इंडेक्स 0 से 3 तक के अक्षर मिलते हैं। अंतिम इंडेक्स 4 का अक्षर शामिल नहीं होता।',
    },
    {
        question: 'Which handler runs when an input loses focus?',
        questionHi: 'इनपुट फ़ील्ड से फ़ोकस हटने पर कौन-सा हैंडलर चलता है?',
        options: ['onclick','onfocus','onblur','onload'], correctAnswer: 2,
        explanation: 'onblur runs when focus leaves the input. onfocus runs when focus enters it.',
        explanationHi: 'फ़ील्ड से फ़ोकस हटने पर onblur और फ़ोकस आने पर onfocus चलता है।',
    },
];

export default function Quiz() {
    return <CourseQuiz course="javascript" questions={questions}/>;
}
