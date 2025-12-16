import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  guideSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Architecture',
      collapsed: false,
      items: [
        'architecture/overview',
        'architecture/prompt-centric-design',
        'architecture/communication-patterns',
        'architecture/state-management',
        'architecture/error-handling',
      ],
    },
    {
      type: 'category',
      label: 'Implementation',
      collapsed: false,
      items: [
        'implementation/getting-started',
        'implementation/configuration',
        'implementation/deployment',
        'implementation/monitoring',
      ],
    },
  ],
  agentsSidebar: [
    'agents/overview',
    {
      type: 'category',
      label: 'Core Agents',
      collapsed: false,
      items: [
        'agents/orchestrator',
        'agents/planner',
        'agents/executor',
        'agents/coder',
        'agents/reviewer',
        'agents/validator',
      ],
    },
    {
      type: 'category',
      label: 'Specialized Agents',
      collapsed: true,
      items: [
        'agents/specialized/debugger',
        'agents/specialized/tester',
        'agents/specialized/documenter',
        'agents/specialized/security-auditor',
      ],
    },
  ],
  promptsSidebar: [
    'prompts/overview',
    {
      type: 'category',
      label: 'System Prompts',
      collapsed: false,
      items: [
        'prompts/system/base-template',
        'prompts/system/role-definition',
        'prompts/system/capability-injection',
      ],
    },
    {
      type: 'category',
      label: 'Task Prompts',
      collapsed: false,
      items: [
        'prompts/task/decomposition',
        'prompts/task/delegation',
        'prompts/task/aggregation',
      ],
    },
    {
      type: 'category',
      label: 'Templates',
      collapsed: false,
      items: [
        'prompts/templates/production-ready',
        'prompts/templates/examples',
      ],
    },
  ],
};

export default sidebars;
