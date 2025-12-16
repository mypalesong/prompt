import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'Multi-Agent Orchestration System',
  tagline: 'Production-Level Prompt-Centric Multi-Agent System Design Guide',
  favicon: 'img/favicon.ico',

  future: {
    v4: true,
  },

  markdown: {
    mermaid: true,
  },
  themes: ['@docusaurus/theme-mermaid'],

  url: 'https://mypalesong.github.io',
  baseUrl: '/prompt/',

  organizationName: 'mypalesong',
  projectName: 'prompt',
  deploymentBranch: 'gh-pages',
  trailingSlash: false,

  onBrokenLinks: 'throw',

  i18n: {
    defaultLocale: 'ko',
    locales: ['ko', 'en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          editUrl: 'https://github.com/mypalesong/prompt/tree/main/docs/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/social-card.png',
    colorMode: {
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Multi-Agent Orchestration',
      logo: {
        alt: 'Multi-Agent Logo',
        src: 'img/logo.svg',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'guideSidebar',
          position: 'left',
          label: 'Guide',
        },
        {
          type: 'docSidebar',
          sidebarId: 'agentsSidebar',
          position: 'left',
          label: 'Agents',
        },
        {
          type: 'docSidebar',
          sidebarId: 'promptsSidebar',
          position: 'left',
          label: 'Prompts',
        },
        {
          href: 'https://github.com/mypalesong/prompt',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Documentation',
          items: [
            {
              label: 'Getting Started',
              to: '/docs/intro',
            },
            {
              label: 'Architecture',
              to: '/docs/architecture/overview',
            },
          ],
        },
        {
          title: 'Agents',
          items: [
            {
              label: 'Orchestrator',
              to: '/docs/agents/orchestrator',
            },
            {
              label: 'Planner',
              to: '/docs/agents/planner',
            },
            {
              label: 'Executor',
              to: '/docs/agents/executor',
            },
          ],
        },
        {
          title: 'Resources',
          items: [
            {
              label: 'GitHub',
              href: 'https://github.com/mypalesong/prompt',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Multi-Agent Orchestration System. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['yaml', 'json', 'bash', 'python', 'typescript'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
