import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';

import styles from './index.module.css';

function HomepageHeader() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <header className={clsx('hero hero--primary', styles.heroBanner)}>
      <div className="container">
        <Heading as="h1" className="hero__title">
          {siteConfig.title}
        </Heading>
        <p className="hero__subtitle">{siteConfig.tagline}</p>
        <div className={styles.buttons}>
          <Link
            className="button button--secondary button--lg"
            to="/docs/intro">
            Get Started
          </Link>
          <Link
            className="button button--outline button--secondary button--lg"
            style={{marginLeft: '1rem'}}
            to="/docs/architecture/overview">
            Architecture
          </Link>
        </div>
      </div>
    </header>
  );
}

type FeatureItem = {
  title: string;
  description: ReactNode;
  icon: string;
};

const FeatureList: FeatureItem[] = [
  {
    title: 'Prompt-Centric Design',
    icon: '📝',
    description: (
      <>
        프롬프트를 중심으로 에이전트 행동을 정의합니다.
        선언적이고 재사용 가능한 프롬프트 컴포넌트로 복잡한 워크플로우를 구성하세요.
      </>
    ),
  },
  {
    title: 'Role-Based Agents',
    icon: '🤖',
    description: (
      <>
        Orchestrator, Planner, Coder, Reviewer, Validator 등
        명확한 역할을 가진 에이전트들이 협력하여 태스크를 수행합니다.
      </>
    ),
  },
  {
    title: 'Production Ready',
    icon: '🚀',
    description: (
      <>
        에러 처리, 상태 관리, 모니터링, 보안 등 프로덕션 환경에
        필요한 모든 요소를 고려한 설계입니다.
      </>
    ),
  },
];

function Feature({title, icon, description}: FeatureItem) {
  return (
    <div className={clsx('col col--4')}>
      <div className="text--center" style={{fontSize: '3rem'}}>
        {icon}
      </div>
      <div className="text--center padding-horiz--md">
        <Heading as="h3">{title}</Heading>
        <p>{description}</p>
      </div>
    </div>
  );
}

function HomepageFeatures(): ReactNode {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className="row">
          {FeatureList.map((props, idx) => (
            <Feature key={idx} {...props} />
          ))}
        </div>
      </div>
    </section>
  );
}

function AgentArchitecture(): ReactNode {
  return (
    <section style={{padding: '4rem 0', background: 'var(--ifm-color-emphasis-100)'}}>
      <div className="container">
        <div className="text--center">
          <Heading as="h2">Agent Architecture</Heading>
          <p>멀티 에이전트 시스템의 핵심 구성요소</p>
        </div>
        <div className="row" style={{marginTop: '2rem'}}>
          <div className="col col--6">
            <pre style={{
              background: 'var(--ifm-color-emphasis-200)',
              padding: '1.5rem',
              borderRadius: '8px',
              fontSize: '0.85rem',
              overflow: 'auto'
            }}>
{`                    ┌──────────────────┐
                    │   Orchestrator   │
                    │  (Task Router)   │
                    └────────┬─────────┘
                             │
           ┌─────────────────┼─────────────────┐
           │                 │                 │
           ▼                 ▼                 ▼
    ┌──────────┐      ┌──────────┐      ┌──────────┐
    │  Planner │      │ Executor │      │ Reviewer │
    └────┬─────┘      └────┬─────┘      └────┬─────┘
         │                 │                  │
         │           ┌─────┴─────┐           │
         │           │           │           │
         ▼           ▼           ▼           ▼
    ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐
    │ Coder  │  │ Tester │  │Debugger│  │Validator│
    └────────┘  └────────┘  └────────┘  └────────┘`}
            </pre>
          </div>
          <div className="col col--6">
            <div style={{padding: '1rem'}}>
              <h4>Core Agents</h4>
              <ul>
                <li><strong>Orchestrator</strong> - 전체 워크플로우 조율</li>
                <li><strong>Planner</strong> - 태스크 분해 및 계획 수립</li>
                <li><strong>Executor</strong> - 도구 호출 및 실행</li>
                <li><strong>Coder</strong> - 코드 생성/수정</li>
                <li><strong>Reviewer</strong> - 품질 검토</li>
                <li><strong>Validator</strong> - 검증 및 테스트</li>
              </ul>
              <Link
                className="button button--primary"
                to="/docs/agents/overview">
                Learn More
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  return (
    <Layout
      title="Home"
      description="Production-Level Prompt-Centric Multi-Agent System Design Guide">
      <HomepageHeader />
      <main>
        <HomepageFeatures />
        <AgentArchitecture />
      </main>
    </Layout>
  );
}
