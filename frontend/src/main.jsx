import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import './theme.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#0f766e',
          colorInfo: '#0f766e',
          colorSuccess: '#15803d',
          colorWarning: '#b7791f',
          colorText: '#15201f',
          colorTextSecondary: '#5f6f6c',
          colorBorder: '#d9e4e2',
          borderRadius: 7,
          fontFamily:
            'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        },
        components: {
          Layout: {
            headerBg: '#ffffff',
            bodyBg: '#f6f8f8'
          },
          Card: {
            borderRadiusLG: 8
          }
        }
      }}
    >
      <App />
    </ConfigProvider>
  </React.StrictMode>
);
