import { Controls, Description, Markdown, Primary, Stories, Subtitle, Title, useOf } from '@storybook/addon-docs/blocks';
import '../src/components/Button/Button.css';

/*
 * The docs page of every component: Storybook's own (title, text, the first story, controls, the other stories)
 * with "Project in Figma" under the text — a link to the component's page in the Figma file, drawn as a Button
 * Secondary Small with the Figma logo.
 */

const FIGMA_FILE = 'https://www.figma.com/design/tdZfpEpkPrEt8Eakka9Lzt/Design-System--SuperConscious-';

/** The short text under each page's title, by its title in the sidebar (pages not listed use their own) */
const DESCRIPTIONS: Record<string, string> = {
  'Components/Alert Banner': 'A message across the top of a page: something went wrong, or an upgrade reminder.',
  'Components/Appointment Status': 'Patient and note statuses.',
  'Components/Bottom Tab/Bottom Tab': 'The bar at the bottom of the screen in the iOS app.',
  'Components/Bottom Tab/Alert': 'A short alert with an icon, shown in the Bottom Tab.',
  'Components/Bottom Tab/Send Slider': 'Slide to send the note to the EHR.',
  'Components/Button': 'Buttons for actions, in several styles and sizes.',
  'Components/Connectivity Dialog': 'Checks whether iScribe can reach every service it needs.',
  'Components/Drawer/Drawer': 'A panel over the page for adding items to the note.',
  'Components/Drawer/Drawer Header': 'The top of a drawer: title, close, search and filter.',
  'Components/Dropdown': 'A field that opens a list of options to pick from.',
  'Components/EHR Icon': 'Shows whether an appointment is linked to an EHR.',
  'Components/Icon Button': 'A button with only an icon.',
  'Components/Mic Settings': 'The mic button, which opens the microphone settings.',
  'Components/Modal BG': 'The dimmed layer behind a popup.',
  'Components/Navigation Bar': 'The bar at the top of the screen in the iOS app.',
  'Components/Popup Message': 'A small dialog that asks to confirm an action or shares a message.',
  'Components/Record/Record Widget': 'Records the visit, then plays it back.',
  'Components/Record/Mini Record Widget iPhone': 'A compact recorder: the time and one button.',
  'Components/Record/Mini Record Widget Web': 'The compact recorder for the web.',
  'Components/Record/Focus Mode': 'A full-screen recorder with a large clock.',
  'Components/Record/Parts': 'The pieces the recorders are built from.',
  'Components/RTN Header (Web)': 'The top of a visit: appointment details, the patient and the recording controls.',
  'Components/RTN Notes/RTN Item (Today)': 'One section of the current note.',
  'Components/RTN Notes/RTN Item (Generated Note)': 'One section of the generated note, with a Copy button.',
  'Components/RTN Notes/RTN Main Frame (Today)': 'The current note and its sections.',
  'Components/RTN Notes/RTN Main Frame (Previous Note)': 'The patient’s previous note, with sections to pull forward into the current note.',
  'Components/RTN Notes/RTN Main Frame (Generated Note)': 'The generated note and the visit transcript.',
  'Components/Schedule List/Schedule List': 'The day’s appointments.',
  'Components/Schedule List/Schedule List Item': 'One appointment in the schedule.',
  'Components/Schedule Side Bar/Schedule Side Bar': 'The provider’s agenda for any day, with filters and pending notes.',
  'Components/Schedule Side Bar/Panels': 'The filter and sort panels of the Schedule Side Bar.',
  'Components/Selection List/Selection List': 'A list of options with one selected.',
  'Components/Selection List/Selection List Item': 'One option in a Selection List.',
  'Components/Success Screen': 'Shown once the recording is sent and the note is on its way.',
  'Components/Tabs/Tabs': 'Tabs allow users to alternate between different sections.',
  'Components/Tabs/Tab Item': 'One tab, with an optional count.',
  'Components/Toast': 'A short confirmation after an action, with an optional Undo.',
  'Components/Toggle': 'An on / off switch.',
  'Components/Tooltip - Web': 'A small label that explains an element.',
  'Components/Web Nav Bar': 'The top navigation bar, for moving between pages.',
  'Components/Web Note Bottom Bar': 'The bar under the note, with the next step: Generate Note, Mark as Complete or Send to EHR.',
  'Pages/Non-integrated Mobile Recording': 'The iOS app recording a visit that isn\'t linked to an EHR appointment.',
  'Pages/Web App': 'The iScribe web app, with a visit open.',
};

/** The page's short text: from DESCRIPTIONS, or the component's own */
const PageDescription = () => {
  const meta = useOf('meta');
  const text = DESCRIPTIONS[meta.preparedMeta.title];
  return text ? <Markdown>{text}</Markdown> : <Description />;
};

/** The Figma page of each component, by its title in the sidebar (the longest match wins, so a sub-component can have its own) */
const FIGMA_PAGES: Record<string, string> = {
  'Components/Alert Banner': '1051:7787',
  'Components/Appointment Status': '1067:23721',
  'Components/Bottom Tab': '697:6493',
  'Components/Button': '679:6184',
  'Components/Connectivity Dialog': '3482:15515',
  'Components/Drawer': '731:5793',
  'Components/Drawer/Drawer Header': '915:13996',
  'Components/Dropdown': '731:6298',
  'Components/EHR Icon': '1082:9313',
  'Components/Icon Button': '674:5252',
  'Components/Mic Settings': '3502:6907',
  'Components/Modal BG': '704:6749',
  'Components/Navigation Bar': '729:1570',
  'Components/Popup Message': '704:6550',
  'Components/Success Screen': '704:6550',
  'Components/Record': '706:6705',
  'Components/RTN Header (Web)': '3320:26730',
  'Components/RTN Notes': '738:862',
  'Components/RTN Notes/RTN Main Frame (Previous Note)': '812:8868',
  'Components/RTN Notes/RTN Main Frame (Generated Note)': '3628:16775',
  'Components/RTN Notes/RTN Item (Generated Note)': '3628:16775',
  'Components/Schedule List': '1133:6822',
  'Components/Schedule Side Bar': '1133:4037',
  'Components/Selection List': '743:6526',
  'Components/Tabs': '1061:21180',
  'Components/Toast': '778:7051',
  'Components/Toggle': '674:5045',
  'Components/Tooltip - Web': '3404:17227',
  'Components/Web Nav Bar': '1031:7813',
  'Components/Web Note Bottom Bar': '3624:4200',
};

export const figmaUrlFor = (title = '') => {
  const key = Object.keys(FIGMA_PAGES)
    .filter((k) => title === k || title.startsWith(`${k}/`))
    .sort((a, b) => b.length - a.length)[0];
  return key ? `${FIGMA_FILE}?node-id=${FIGMA_PAGES[key].replace(':', '-')}` : undefined;
};

/** The Figma logo (sized to the button's icon in preview-head.html) */
const FigmaLogo = () => (
  <svg width="20" height="20" viewBox="0 0 38 57" aria-hidden="true" focusable="false">
    <path fill="#1abcfe" d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z" />
    <path fill="#0acf83" d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z" />
    <path fill="#ff7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z" />
    <path fill="#f24e1e" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z" />
    <path fill="#a259ff" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z" />
  </svg>
);

const FigmaLink = () => {
  const meta = useOf('meta');
  const url = figmaUrlFor(meta.preparedMeta.title);
  if (!url) return null;
  return (
    <a className="is-button is-button--secondary is-button--small is-docs-figma" href={url} target="_blank" rel="noreferrer">
      <span className="is-button__icon" aria-hidden="true">
        <FigmaLogo />
      </span>
      <span className="is-button__label">Project in Figma</span>
    </a>
  );
};

/** The controls of the first story, unless the component sets docs.controls to false (its canvas has its own) */
const MainControls = () => {
  const meta = useOf('meta');
  if (meta.preparedMeta.parameters?.docs?.controls === false) return null;
  return <Controls />;
};

/** The other stories; the first one too, unless the component sets docs.primaryInStories to false */
const OtherStories = () => {
  const meta = useOf('meta');
  return <Stories includePrimary={meta.preparedMeta.parameters?.docs?.primaryInStories !== false} />;
};

export const DocsPage = () => (
  <>
    <Title />
    <Subtitle />
    <PageDescription />
    <FigmaLink />
    <Primary />
    <MainControls />
    <OtherStories />
  </>
);
