// Keep the source snippet visible. Add missing inputs only to the editable copy.
export function prepareExample(source: string) {
    let code = source;
    let html = '';
    if (source.startsWith('// Examples of using keywords')) code = 'let age = 20;\n' + source;
    if (source.startsWith('// Syntax of Conditional')) {
        code = 'const condition = true, expressionIfTrue = "Yes", expressionIfFalse = "No";\n' +
            source.replace('condition ? expressionIfTrue : expressionIfFalse;', 'console.log(condition ? expressionIfTrue : expressionIfFalse);');
    }
    if (source.startsWith('// Basic structure of conditional')) {
        code = 'let condition = true;\n' + source.replace('// code to be executed if condition is true', 'console.log("Condition met");');
    }
    if (source.startsWith('// Basic Switch')) {
        code = 'let expression = 2, value1 = 1, value2 = 2;\n' + source
            .replace('// code block', 'console.log("First");')
            .replace('// code block', 'console.log("Second");')
            .replace('// code block', 'console.log("Other");');
    }
    if (source.startsWith('switch(grade)')) code = (source.includes("case 'A'") ? "let grade = 'B';" : "let grade = 4;") + '\n' + source;
    if (source.startsWith('// Function Declaration')) {
        code = source.replace('const functionName = function', 'const expression = function')
            .replace('const functionName = (', 'const arrow = (').replaceAll('return value;', 'return parameters * 2;')
            + '\nconsole.log(functionName(2), expression(3), arrow(4));';
    }
    if (source.startsWith('// Example 1: Password')) {
        code = source.replace('guess = Number(prompt("Guess a number between 1 and 100:"));',
            'let input = prompt("Guess a number between 1 and 100:");\n    if (input === null) break;\n    guess = Number(input);');
    }
    if (source.startsWith('// Click Event Example')) {
        const functions = source.match(/^function [\s\S]*?^}/gm) ?? [];
        html = source.replace(/^function [\s\S]*?^}/gm, '').replace(/^\/\/ .*/gm, '').trim();
        code = functions.join('\n\n') + '\n\ndocument.querySelector("form").addEventListener("submit", e => e.preventDefault());';
    }
    if (source.startsWith('// < button')) {
        html = '<button onclick="this.style.backgroundColor=\'yellow\'">Click me</button>';
        code = '';
    }
    if (source.startsWith('// Select elements')) html = '<button class="card" id="myId">Click me</button>';
    if (source.startsWith('// Template literals')) {
        code = 'const name = "Knobly", age = 20;\nconst obj1 = { x: 1 }, obj2 = { y: 2 };\nconst user = { profile: { name } };\n' + source +
            '\nconsole.log(msg, x, y, first, rest, merged, value);';
    }
    if (source.startsWith('// Count vowels')) {
        code = source.replace('str.toLowerCase().match(/[aeiou]/g).length', '(str.toLowerCase().match(/[aeiou]/g) || []).length') +
            '\nconsole.log(countVowels("Hello"), capitalizeWords("hello there"), isPalindrome("level"), getDomain("user@example.com"));';
    }
    if (source.startsWith('// Real-world examples')) code = source.replace('let isLoggedIn = true;', 'let isLoggedIn = false;');
    if (source.startsWith('// Circle Area')) code += '\nconsole.log(circleArea(2), hypotenuse(3, 4), degreesToRadians(90));';
    if (source.startsWith('// Calculate area')) code += '\nconsole.log(calculateArea(5, 3), isEven(4), greetUser());';
    if (source.startsWith('// var:') || source.startsWith('let name = "Knobly"')) code += '\nconsole.log(name, PI);';
    if (source.startsWith('// Valid variable')) code += '\nconsole.log(name, age123, _privateVar, $specialVar, firstName, user_name);';
    if (source.startsWith('// Single-line comment')) code += '\nconsole.log(result);';
    if (source.startsWith('let str =')) code += '\nconsole.log(str);';
    return {code, html};
}
