import { useState } from 'react';
import { fontFamilies, textStyles, type TextStyle } from '../styles/typography';
import './TypeStyles.css';

const WEIGHT: Record<number, string> = { 400: 'Regular', 500: 'Medium', 600: 'SemiBold' };

const Copy = ({ value }: { value: string }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable — ignore */
    }
  };
  return (
    <button type="button" className="is-type__token" onClick={copy} title={`Copy ${value}`}>
      {copied ? 'Copied!' : value}
    </button>
  );
};

/** The three families (Figma Font variables Family/Sans · Display · Mono) */
export const FontFamilies = () => (
  <div className="is-type__families">
    {Object.values(fontFamilies).map((f) => (
      <div key={f.cssVar} className="is-type__family">
        <span className="is-type__family-sample" style={{ fontFamily: `var(${f.cssVar})` }}>
          Aa
        </span>
        <span className="is-type__family-name">{f.name}</span>
        <span className="is-type__meta">{f.figma}</span>
        <Copy value={`var(${f.cssVar})`} />
      </div>
    ))}
  </div>
);

const Row = ({ style }: { style: TextStyle }) => (
  <tr>
    <td className="is-type__sample-cell">
      <span
        className="is-type__sample"
        style={{ font: `var(${style.cssVar})`, letterSpacing: style.letterSpacing, textTransform: style.textTransform }}
      >
        {style.family === 'mono'
          ? '00:42'
          : style.name.startsWith('Display')
            ? 'Your note is on the way'
            : style.name.startsWith('Focus Mode')
              ? 'Ready to Record'
              : 'Sarah Johnson, 42'}
      </span>
    </td>
    <td>
      <span className="is-type__name">{style.name}</span>
      <span className="is-type__meta">{style.description}</span>
    </td>
    <td className="is-type__spec">
      {fontFamilies[style.family].name} {style.family === 'sans' ? WEIGHT[style.weight] : ''}
      <br />
      {style.size}px / {style.lineHeight}px
      {style.letterSpacing ? ` · ${style.letterSpacing.endsWith('em') ? `${parseFloat(style.letterSpacing) * 100}%` : style.letterSpacing}` : ''}
      {style.textTransform ? ' · Upper case' : ''}
    </td>
    <td>
      <Copy value={`font: var(${style.cssVar});`} />
    </td>
  </tr>
);

/** Every Figma text style in one group (Display, Title, List Item, Body, Label, Caption, Mono, Focus Mode) */
export const TextStyleTable = ({ group }: { group: string }) => (
  <div className="is-type__scroll">
    <table className="is-type">
      <thead>
        <tr>
          <th>Sample</th>
          <th>Style</th>
          <th>Font · Size / Line height</th>
          <th>CSS</th>
        </tr>
      </thead>
      <tbody>
        {textStyles
          .filter((s) => s.name.split('/')[0] === group)
          .map((s) => (
            <Row key={s.name} style={s} />
          ))}
      </tbody>
    </table>
  </div>
);
