import React, { useState } from 'react';
import { Layout, Menu, Button, message } from 'antd';
import {
  PlusOutlined,
  UnorderedListOutlined,
  UploadOutlined,
  LogoutOutlined,
  UserOutlined,
  BarChartOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { providerLogout, getCurrentProvider } from '../services/providerAuth';
import AddProductForm from '../components/provider/AddProductForm';
import ProductList from '../components/provider/ProductList';
import BulkUpload from '../components/provider/BulkUpload';
import ProviderAnalytics from '../components/provider/ProviderAnalytics';

const { Header, Sider, Content } = Layout;

const ProviderDashboard = () => {
  const navigate = useNavigate();
  const [selectedMenu, setSelectedMenu] = useState('add-product');
  const provider = getCurrentProvider();

  const handleLogout = () => {
    providerLogout();
    message.success('Logged out successfully');
    navigate('/provider-login');
  };

  const menuItems = [
    {
      key: 'add-product',
      icon: <PlusOutlined />,
      label: 'Add New Product'
    },
    {
      key: 'bulk-upload',
      icon: <UploadOutlined />,
      label: 'Bulk Upload'
    },
    {
      key: 'product-list',
      icon: <UnorderedListOutlined />,
      label: 'Product List'
    },
    {
      key: 'analytics',
      icon: <BarChartOutlined />,
      label: 'Data Analytics'
    }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{
        background: '#3B82F6',
        padding: '0 clamp(12px, 2vw, 24px)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '8px'
      }}>
        <div style={{ color: 'white', fontSize: 'clamp(16px, 2.5vw, 20px)', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          Insurance Provider Management System
        </div>
        <div style={{ color: 'white', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <UserOutlined />
            <span style={{ fontSize: 'clamp(12px, 1.5vw, 14px)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
              {provider?.username || 'Insurance Provider'}
            </span>
            {provider?.companyName && (
              <span style={{ opacity: 0.8, fontSize: 'clamp(12px, 1.5vw, 14px)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '150px' }}>
                ({provider.companyName})
              </span>
            )}
          </div>
          <Button
            type="default"
            icon={<LogoutOutlined />}
            onClick={handleLogout}
            style={{
              background: 'transparent',
              color: 'white',
              borderColor: 'white',
              fontSize: 'clamp(12px, 1.5vw, 14px)'
            }}
          >
            Logout
          </Button>
        </div>
      </Header>

      <Layout>
        <Sider width={250} style={{ background: '#fff' }}>
          <Menu
            mode="inline"
            selectedKeys={[selectedMenu]}
            onClick={({ key }) => setSelectedMenu(key)}
            items={menuItems}
            style={{ height: '100%', borderRight: 0, paddingTop: 16 }}
          />
        </Sider>

        <Layout style={{ padding: '24px' }}>
          <Content
            style={{
              background: '#fff',
              padding: 24,
              margin: 0,
              minHeight: 280,
              borderRadius: 8
            }}
          >
            {selectedMenu === 'add-product' && (
              <AddProductForm
                onSuccess={() => setSelectedMenu('product-list')}
              />
            )}
            {selectedMenu === 'bulk-upload' && <BulkUpload />}
            {selectedMenu === 'product-list' && <ProductList />}
            {selectedMenu === 'analytics' && <ProviderAnalytics />}
          </Content>
        </Layout>
      </Layout>
    </Layout>
  );
};

export default ProviderDashboard;
