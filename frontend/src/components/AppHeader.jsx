import React from 'react';
import { Avatar, Button } from 'antd';
import {
  AppstoreOutlined,
  CalculatorOutlined,
  FileTextOutlined,
  FunctionOutlined,
  HistoryOutlined,
  LogoutOutlined,
  SafetyCertificateOutlined,
  UserOutlined
} from '@ant-design/icons';

const AppHeader = ({
  title = 'CoverWise Australia',
  subtitle = 'AI-assisted health cover workspace',
  currentUser,
  avatarUrl,
  navigate,
  onLogout,
  showMainNav = true,
  backLabel,
  onBack
}) => (
  <header className="app-header">
    <div className="app-brand">
      <span className="brand-mark">
        <SafetyCertificateOutlined />
      </span>
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </div>

    {showMainNav && (
      <nav className="app-nav" aria-label="Primary">
        <Button type="text" icon={<FunctionOutlined />} onClick={() => navigate('/compare')}>
          Compare
        </Button>
        <Button type="text" icon={<CalculatorOutlined />} onClick={() => navigate('/cost-chat')}>
          Cost check
        </Button>
        <Button type="text" icon={<FileTextOutlined />} onClick={() => navigate('/insurance-summary')}>
          Summaries
        </Button>
        <Button type="text" icon={<AppstoreOutlined />} onClick={() => navigate('/insurance-products')}>
          Products
        </Button>
      </nav>
    )}

    <div className="app-user">
      {onBack && (
        <Button onClick={onBack}>
          {backLabel || 'Back'}
        </Button>
      )}
      <Avatar size={34} src={avatarUrl} icon={<UserOutlined />} />
      <span className="app-user-name">{currentUser?.username || 'Guest'}</span>
      <Button icon={<UserOutlined />} onClick={() => navigate('/profile')}>
        Profile
      </Button>
      <Button icon={<HistoryOutlined />} onClick={() => navigate('/recommendations')}>
        History
      </Button>
      {onLogout && (
        <Button icon={<LogoutOutlined />} onClick={onLogout}>
          Log out
        </Button>
      )}
    </div>
  </header>
);

export default AppHeader;
