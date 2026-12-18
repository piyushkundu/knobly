import type { Block } from '@/lib/javascript-course';
import Playground from './Playground';

const tags = { h3:'h3', h4:'h4', ul:'ul', ol:'ol', li:'li', p:'p', strong:'strong' } as const;

export default function LessonContent({nodes}: {nodes: Block[]}) {
    return nodes.map(({tag, text, hi, children, code, rows}, index) => {
        if (code !== undefined) return <Playground key={index} source={code}/>;
        if (rows) return <div key={index} className="sc-table-scroll" tabIndex={0}>
            <table>
                <thead><tr>{rows[0].map((cell, i) => <th key={i} scope="col">{cell}</th>)}</tr></thead>
                <tbody>{rows.slice(1).map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
            </table>
        </div>;
        if (tag === 'br') return <br key={index}/>;
        if (tag === 'answer') return <details key={index} className="js-answer">
            <summary>Show expected output <span lang="hi">· सही आउटपुट देखें</span></summary>
            <code>{text}</code>
        </details>;
        const content = <>
            {text}
            {hi && <span lang="hi" className="js-hindi">{hi}</span>}
            {children && <LessonContent nodes={children}/>}
        </>;
        if (!tag) return hi ? <span key={index}>{content}</span> : text;
        if (tag === 'practice' || tag === 'aside') return <div key={index} className={'js-' + tag}>{content}</div>;
        const Tag = tags[tag as keyof typeof tags];
        return <Tag key={index}>{content}</Tag>;
    });
}
