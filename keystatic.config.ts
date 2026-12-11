// Keystatic: the visual editor at /keystatic.
// Every page's text lives in src/content as YAML files. This file only describes the forms.
// Storage: GitHub mode on the live site (edits are committed to the repo and Vercel redeploys).
// For local editing without GitHub, set PUBLIC_KEYSTATIC_MODE=local in a .env file.
import { config, fields, collection, singleton } from '@keystatic/core';

const REPO = 'joshuaedo/portfolio-v5-astro'; // change if you name the repository differently

const stat = fields.object({
  value: fields.text({ label: 'Figure', description: 'Shown large, e.g. 400+' }),
  label: fields.text({ label: 'Label' }),
});
const statList = (label: string) =>
  fields.array(stat, { label, itemLabel: (p) => `${p.fields.value.value} ${p.fields.label.value}` });
const textList = (label: string, description?: string) =>
  fields.array(fields.text({ label: 'Item', multiline: true }), { label, description, itemLabel: (p) => p.value.slice(0, 70) });
const link = fields.object({ label: fields.text({ label: 'Label' }), url: fields.url({ label: 'URL' }) });
const linkList = (label: string) => fields.array(link, { label, itemLabel: (p) => p.fields.label.value });
const paragraphs = (label: string) =>
  fields.array(fields.text({ label: 'Paragraph', multiline: true }), { label, itemLabel: (p) => p.value.slice(0, 70) });
const block = fields.object({
  heading: fields.text({ label: 'Heading' }),
  body: fields.text({ label: 'Text', multiline: true }),
});
const experience = fields.object({
  role: fields.text({ label: 'Role' }),
  org: fields.text({ label: 'Organisation' }),
  dates: fields.text({ label: 'Dates' }),
  summary: fields.text({ label: 'Summary', multiline: true }),
  points: textList('Points'),
});

const entry = () => fields.object({ title: fields.text({ label: 'Title' }), org: fields.text({ label: 'Organisation' }), dates: fields.text({ label: 'Dates' }) });

const discipline = (label: string, path: string) =>
  singleton({
    label,
    path,
    format: { data: 'yaml' },
    schema: {
      number: fields.text({ label: 'Section number', description: 'e.g. 01' }),
      title: fields.text({ label: 'Title' }),
      lead: fields.text({ label: 'Lead line', multiline: true }),
      intro: paragraphs('Introduction'),
      stats: statList('Key figures'),
      rhythm: fields.array(fields.object({ when: fields.text({ label: 'When' }), what: fields.text({ label: 'What happens', multiline: true }) }), {
        label: 'How the work runs (shown instead of figures when filled in)', itemLabel: (p) => p.fields.when.value,
      }),
      capabilities: fields.array(block, { label: 'What I do', itemLabel: (p) => p.fields.heading.value }),
      experience: fields.array(experience, { label: 'Experience', itemLabel: (p) => `${p.fields.role.value}, ${p.fields.org.value}` }),
      skills: fields.array(fields.text({ label: 'Skill' }), { label: 'Skills and tools', itemLabel: (p) => p.value }),
      seoDescription: fields.text({ label: 'Search description', multiline: true }),
    },
  });

export default config({
  storage:
    import.meta.env.PUBLIC_KEYSTATIC_MODE === 'local'
      ? { kind: 'local' }
      : { kind: 'github', repo: REPO },
  ui: {
    brand: { name: 'Josh.' },
    navigation: {
      Pages: ['home', 'finance', 'engineering', 'technology', 'about', 'resume', 'archive', 'wrapped'],
      Work: ['projects'],
      Site: ['settings'],
    },
  },
  singletons: {
    settings: singleton({
      label: 'Site settings',
      path: 'src/content/pages/settings',
      format: { data: 'yaml' },
      schema: {
        name: fields.text({ label: 'Name' }),
        disciplines: fields.text({ label: 'Disciplines line', description: 'Shown under your name and in search results' }),
        email: fields.text({ label: 'Email' }),
        socials: linkList('Social links'),
        strava: fields.url({ label: 'Strava profile URL', description: 'Shown in the footer and on About' }),
        birthdayLabel: fields.text({ label: 'Birthday site link label' }),
        birthdayUrl: fields.url({ label: 'Birthday site URL' }),
        birthdayNote: fields.text({ label: 'Birthday site note' }),
        seoTitle: fields.text({ label: 'Default page title' }),
        seoDescription: fields.text({ label: 'Default search description', multiline: true }),
        ogImage: fields.url({ label: 'Link preview image URL' }),
      },
    }),
    home: singleton({
      label: 'Home',
      path: 'src/content/pages/home',
      format: { data: 'yaml' },
      schema: {
        kicker: fields.text({ label: 'Small line above the headline' }),
        headline: fields.text({ label: 'Headline' }),
        intro: fields.text({ label: 'Introduction', multiline: true }),
        heroStats: statList('Hero figures'),
        financeTitle: fields.text({ label: 'Finance section title' }),
        financeText: paragraphs('Finance section text'),
        engineeringTitle: fields.text({ label: 'Engineering section title' }),
        engineeringText: paragraphs('Engineering section text'),
        technologyTitle: fields.text({ label: 'Technology section title' }),
        technologyText: paragraphs('Technology section text'),
        aboutTeaser: fields.text({ label: 'About teaser', multiline: true }),
        contactTitle: fields.text({ label: 'Contact title' }),
        contactText: fields.text({ label: 'Contact text', multiline: true }),
      },
    }),
    finance: discipline('Finance & Operations', 'src/content/pages/finance'),
    engineering: discipline('Civil Engineering', 'src/content/pages/engineering'),
    technology: discipline('Technology', 'src/content/pages/technology'),
    wrapped: singleton({
      label: '2026, wrapped (the story)',
      path: 'src/content/pages/wrapped',
      format: { data: 'yaml' },
      schema: {
        title: fields.text({ label: 'Page title' }),
        slides: fields.array(
          fields.object({
            kind: fields.select({
              label: 'Slide type',
              description: 'Text is a normal slide. The others pull in their own content from the sections further down this page.',
              options: [
                { label: 'Cover', value: 'cover' },
                { label: 'Text', value: 'text' },
                { label: 'Football (shows the photo below)', value: 'football' },
                { label: 'Running (draws the half-marathon route)', value: 'run' },
                { label: 'Loaded fries (shows the table)', value: 'fries' },
                { label: 'Music (shows your Wrapped cards)', value: 'music' },
                { label: 'List', value: 'list' },
                { label: 'Numbers (each line: number | what it means)', value: 'numbers' },
                { label: 'Last slide', value: 'outro' },
              ],
              defaultValue: 'text',
            }),
            kicker: fields.text({ label: 'Small label at the top', description: 'e.g. February' }),
            title: fields.text({ label: 'Big line', multiline: true }),
            body: fields.text({ label: 'Smaller text', multiline: true }),
            tone: fields.select({
              label: 'Background',
              options: [{ label: 'Dark', value: 'dark' }, { label: 'Violet', value: 'violet' }, { label: 'Lilac', value: 'lilac' }],
              defaultValue: 'dark',
            }),
            items: fields.array(fields.text({ label: 'Line', multiline: true }), {
              label: 'Lines (for List and Numbers slides)',
              description: 'Numbers slides: write each line as  62,954 | minutes of music',
              itemLabel: (p) => p.value.slice(0, 60),
            }),
          }),
          { label: 'Slides, in order', itemLabel: (p) => `${p.fields.kicker.value} · ${p.fields.title.value.slice(0, 50)}` }
        ),
        football: fields.object({
          image: fields.image({
            label: 'Football photo',
            description: 'Portrait, 4:5. At least 1200 × 1500 px. JPG or WebP, under 600 KB.',
            directory: 'public/images/about',
            publicPath: '/images/about/',
          }),
          imageAlt: fields.text({ label: 'Describe the photo', description: 'For screen readers, e.g. João Pedro celebrating a goal for Chelsea' }),
          credit: fields.text({ label: 'Photo credit (optional)' }),
          player: fields.text({ label: 'Player name' }),
        }, { label: 'Football' }),
        running: fields.object({
          stats: statList('Running figures (the first three show)'),
        }, { label: 'Running' }),
        fries: fields.object({
          places: fields.array(fields.object({
            place: fields.text({ label: 'Place' }),
            taste: fields.number({ label: 'Taste', step: 0.1 }),
            filling: fields.number({ label: 'Filling', step: 0.1 }),
            ratio: fields.number({ label: 'Chicken to fries ratio', step: 0.1 }),
            cheese: fields.number({ label: 'Cheese', step: 0.1 }),
            service: fields.number({ label: 'Service', step: 0.1 }),
            price: fields.number({ label: 'Value for money', step: 0.1 }),
          }), { label: 'Scores (the average is worked out for you)', itemLabel: (p) => p.fields.place.value }),
        }, { label: 'Loaded fries' }),
        music: fields.object({
          artists: fields.array(fields.text({ label: 'Artist' }), { label: 'Top artists', itemLabel: (p) => p.value }),
          wrapped: fields.array(
            fields.image({
              label: 'Wrapped card',
              description: "Upload the images straight from Spotify's share menu. They're 1080 × 1920 (tall, 9:16).",
              directory: 'public/images/about/wrapped',
              publicPath: '/images/about/wrapped/',
            }),
            { label: 'Wrapped cards, in order' }
          ),
        }, { label: 'Music' }),
        seoDescription: fields.text({ label: 'Search description', multiline: true }),
      },
    }),
    about: singleton({
      label: 'About',
      path: 'src/content/pages/about',
      format: { data: 'yaml' },
      schema: {
        kicker: fields.text({ label: 'Small line above the headline' }),
        headline: fields.text({ label: 'Headline' }),
        intro: paragraphs('Introduction'),
        pillars: fields.array(fields.object({
          title: fields.text({ label: 'Title' }), href: fields.text({ label: 'Link' }), line: fields.text({ label: 'One line', multiline: true }),
        }), { label: 'The three disciplines', itemLabel: (p) => p.fields.title.value }),
        education: fields.array(fields.object({
          title: fields.text({ label: 'Qualification' }), org: fields.text({ label: 'School' }), dates: fields.text({ label: 'Dates' }),
          points: fields.array(fields.text({ label: 'Point', multiline: true }), { label: 'Details', itemLabel: (p) => p.value.slice(0, 60) }),
        }), { label: 'Education', itemLabel: (p) => p.fields.title.value }),
        training: fields.array(entry(), { label: 'Training and courses', itemLabel: (p) => p.fields.title.value }),
        activities: fields.array(entry(), { label: 'Activities', itemLabel: (p) => p.fields.org.value }),
        service: fields.object({
          title: fields.text({ label: 'Role' }), org: fields.text({ label: 'Organisation' }), dates: fields.text({ label: 'Dates' }),
          points: fields.array(fields.text({ label: 'Point', multiline: true }), { label: 'Details', itemLabel: (p) => p.value.slice(0, 60) }),
        }, { label: 'National service' }),
        skills: fields.array(fields.object({ group: fields.text({ label: 'Area' }), items: fields.text({ label: 'Skills', multiline: true }) }), {
          label: 'Skills', itemLabel: (p) => p.fields.group.value,
        }),
        tools: fields.array(fields.object({ group: fields.text({ label: 'Group' }), items: fields.text({ label: 'Tools', multiline: true }) }), {
          label: 'Tools', itemLabel: (p) => p.fields.group.value,
        }),
        languages: fields.array(fields.object({ name: fields.text({ label: 'Language' }), level: fields.text({ label: 'Level' }) }), {
          label: 'Languages', itemLabel: (p) => p.fields.name.value,
        }),
        wrappedLine: fields.text({ label: 'Line before the Wrapped link' }),
        wrappedLabel: fields.text({ label: 'Wrapped link text' }),
        seoDescription: fields.text({ label: 'Search description', multiline: true }),
      },
    }),
    resume: singleton({
      label: 'Work with me',
      path: 'src/content/pages/resume',
      format: { data: 'yaml' },
      schema: {
        kicker: fields.text({ label: 'Small line above the headline' }),
        title: fields.text({ label: 'Headline' }),
        intro: fields.text({ label: 'Introduction', multiline: true }),
        emailTitle: fields.text({ label: 'Email card: title' }),
        emailText: fields.text({ label: 'Email card: text', multiline: true }),
        formTitle: fields.text({ label: 'Form card: title' }),
        formText: fields.text({ label: 'Form card: text', multiline: true }),
        formUrl: fields.url({ label: 'Google Form link', description: 'Paste the link from the Send button in Google Forms. Leave empty to hide the form card.' }),
        formLabel: fields.text({ label: 'Form button text' }),
        resumeTitle: fields.text({ label: 'Resume card: title' }),
        resumeText: fields.text({ label: 'Resume card: text', multiline: true }),
        updated: fields.text({ label: 'Resume last updated' }),
        downloads: fields.array(fields.object({
          label: fields.text({ label: 'Label' }), note: fields.text({ label: 'Note' }),
          file: fields.file({ label: 'PDF', directory: 'public/resume', publicPath: '/resume/' }),
        }), { label: 'Resume downloads', itemLabel: (p) => p.fields.label.value }),
        previews: fields.array(fields.image({ label: 'Page preview', directory: 'public/resume', publicPath: '/resume/' }), { label: 'Resume page previews' }),
        seoDescription: fields.text({ label: 'Search description', multiline: true }),
      },
    }),
    archive: singleton({
      label: 'Archive',
      path: 'src/content/pages/archive',
      format: { data: 'yaml' },
      schema: {
        intro: fields.text({ label: 'Introduction', multiline: true }),
        items: fields.array(
          fields.object({
            title: fields.text({ label: 'Title' }),
            year: fields.text({ label: 'Year' }),
            note: fields.text({ label: 'Note', multiline: true }),
            url: fields.text({ label: 'Link', description: 'Leave empty if the project is offline' }),
          }),
          { label: 'Archived projects', itemLabel: (p) => `${p.fields.year.value} · ${p.fields.title.value}` }
        ),
      },
    }),
  },
  collections: {
    projects: collection({
      label: 'Projects and case studies',
      slugField: 'title',
      path: 'src/content/projects/*',
      format: { data: 'yaml' },
      columns: ['discipline', 'order'],
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        discipline: fields.select({
          label: 'Discipline',
          options: [
            { label: 'Finance & Operations', value: 'finance' },
            { label: 'Civil Engineering', value: 'engineering' },
            { label: 'Technology', value: 'technology' },
          ],
          defaultValue: 'finance',
        }),
        order: fields.integer({ label: 'Order within discipline', defaultValue: 1 }),
        featured: fields.checkbox({ label: 'Featured (shown large, and on the home page)', defaultValue: true }),
        archived: fields.checkbox({ label: 'Hidden (archived)', description: 'Tick to hide this project everywhere. Untick to bring it back.', defaultValue: false }),
        org: fields.text({ label: 'Organisation' }),
        dates: fields.text({ label: 'Dates' }),
        involvement: fields.text({ label: 'My involvement', description: 'e.g. Individual research, Group project, Internship' }),
        summary: fields.text({ label: 'One-line summary', multiline: true }),
        facts: fields.array(fields.object({ label: fields.text({ label: 'Label' }), value: fields.text({ label: 'Value' }) }), {
          label: 'Key facts', itemLabel: (p) => p.fields.label.value,
        }),
        context: paragraphs('Context'),
        role: textList('What I did'),
        process: textList('How it worked'),
        outcomes: textList('Outcomes'),
        observed: textList('Observed, not personally executed', 'Leave empty if not relevant'),
        media: fields.array(
          fields.object({
            src: fields.text({ label: 'Image path or URL', description: 'e.g. /images/work/cbrD.svg' }),
            alt: fields.text({ label: 'Alt text' }),
            caption: fields.text({ label: 'Caption', multiline: true }),
            wide: fields.checkbox({ label: 'Full width', defaultValue: false }),
          }),
          { label: 'Images and figures', itemLabel: (p) => p.fields.caption.value.slice(0, 60) }
        ),
        stack: fields.array(fields.text({ label: 'Tool' }), { label: 'Tools and stack', itemLabel: (p) => p.value }),
        links: linkList('Links'),
        cover: fields.text({ label: 'Hover preview image URL', description: 'Optional' }),
        note: fields.text({ label: 'Evidence note', multiline: true }),
      },
    }),
  },
});
