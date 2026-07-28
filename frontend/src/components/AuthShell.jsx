import React from 'react';
import { Card } from 'antd';
import { SafetyCertificateOutlined } from '@ant-design/icons';

const AuthShell = ({ title, subtitle, children }) => (
  <div className="auth-page">
    <section className="auth-story">
      <div className="brand-lockup">
        <span className="brand-mark">
          <SafetyCertificateOutlined />
        </span>
        <span>CoverWise Australia</span>
      </div>

      <div className="auth-copy">
        <div className="eyebrow">Australian private health cover assistant</div>
        <h1>Clearer insurance decisions, before you commit.</h1>
        <p>
          A focused advisory workspace for comparing Australian health cover, checking likely
          medical costs, and keeping a record of your consultation history.
        </p>
      </div>

      <div className="trust-row">
        <div className="trust-card">
          <strong>Official-source focused</strong>
          <span>Product information is framed around insurer-published policy details.</span>
        </div>
        <div className="trust-card">
          <strong>Australia only</strong>
          <span>Designed for users evaluating cover in the Australian healthcare context.</span>
        </div>
        <div className="trust-card">
          <strong>Decision support</strong>
          <span>Not financial, medical, legal, or insurance advice.</span>
        </div>
      </div>
    </section>

    <section className="auth-panel">
      <Card className="auth-card" variant="borderless">
        <div className="auth-title">
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        {children}
      </Card>
    </section>
  </div>
);

export default AuthShell;
