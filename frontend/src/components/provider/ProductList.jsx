import React, { useState, useEffect } from 'react';
import { Table, Tag, Button, message, Space, Popconfirm, Modal, Descriptions, List } from 'antd';
import { DeleteOutlined, CheckCircleOutlined, EyeOutlined } from '@ant-design/icons';
import axios from 'axios';
import { getProviderToken } from '../../services/providerAuth';

const ProductList = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const token = getProviderToken();
      const response = await axios.get('/api/provider/products', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        setProducts(response.data.data);
      }
    } catch (error) {
      message.error('Failed to fetch product list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleDelete = async (id) => {
    try {
      const token = getProviderToken();
      const response = await axios.delete(`/api/provider/products/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        message.success('Product deleted successfully');
        fetchProducts();
      }
    } catch (error) {
      message.error('Failed to delete product');
    }
  };

  const handleViewDetail = (product) => {
    setSelectedProduct(product);
    setDetailModalVisible(true);
  };

  const handleCloseDetail = () => {
    setDetailModalVisible(false);
    setSelectedProduct(null);
  };

  const columns = [
    {
      title: 'Product Name',
      dataIndex: 'name',
      key: 'name',
      width: 200
    },
    {
      title: 'Provider',
      dataIndex: 'provider',
      key: 'provider',
      width: 120
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type) => {
        const colorMap = {
          'Hospital': 'blue',
          'Extras': 'green',
          'Combined': 'purple'
        };
        return <Tag color={colorMap[type]}>{type}</Tag>;
      }
    },
    {
      title: 'Monthly Premium',
      dataIndex: 'base_premium',
      key: 'base_premium',
      width: 100,
      render: (premium) => `$${premium?.toFixed(2)}`
    },
    {
      title: 'Coverage',
      key: 'coverage',
      width: 200,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          {record.coverage_hospital ? <Tag icon={<CheckCircleOutlined />} color="success">Hospital</Tag> : null}
          {record.coverage_dental ? <Tag icon={<CheckCircleOutlined />} color="success">Dental</Tag> : null}
          {record.coverage_optical ? <Tag icon={<CheckCircleOutlined />} color="success">Optical</Tag> : null}
          {record.coverage_physio ? <Tag icon={<CheckCircleOutlined />} color="success">Physio</Tag> : null}
          {record.coverage_extras ? <Tag icon={<CheckCircleOutlined />} color="success">Extras</Tag> : null}
        </Space>
      )
    },
    {
      title: 'Excess',
      dataIndex: 'excess_amount',
      key: 'excess_amount',
      width: 100,
      render: (amount) => `$${amount?.toFixed(0)}`
    },
    {
      title: 'Discounts',
      key: 'discounts',
      width: 120,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          {record.student_discount > 0 && <Tag>Student {record.student_discount}%</Tag>}
          {record.family_discount > 0 && <Tag>Family {record.family_discount}%</Tag>}
        </Space>
      )
    },
    {
      title: 'Created At',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      render: (date) => new Date(date).toLocaleString('en-US')
    },
    {
      title: 'Actions',
      key: 'action',
      width: 150,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            Details
          </Button>
          <Popconfirm
            title="Are you sure you want to delete this product?"
            onConfirm={() => handleDelete(record.id)}
            okText="Confirm"
            cancelText="Cancel"
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2>Product List</h2>
        <Button onClick={fetchProducts} loading={loading}>
          Refresh
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={products}
        rowKey="id"
        loading={loading}
        scroll={{ x: 1200 }}
        pagination={{
          pageSize: 10,
          showTotal: (total) => `Total ${total} products`
        }}
      />

      {/* Product detail modal */}
      <Modal
        title="Product Details"
        open={detailModalVisible}
        onCancel={handleCloseDetail}
        footer={[
          <Button key="close" onClick={handleCloseDetail}>
            Close
          </Button>
        ]}
        width={800}
      >
        {selectedProduct && (
          <div>
            <Descriptions bordered column={2}>
              <Descriptions.Item label="Product Name" span={2}>
                {selectedProduct.name}
              </Descriptions.Item>
              <Descriptions.Item label="Provider">
                {selectedProduct.provider}
              </Descriptions.Item>
              <Descriptions.Item label="Type">
                <Tag color={
                  selectedProduct.type === 'Hospital' ? 'blue' :
                    selectedProduct.type === 'Extras' ? 'green' : 'purple'
                }>
                  {selectedProduct.type}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Monthly Premium">
                ${selectedProduct.base_premium?.toFixed(2)}
              </Descriptions.Item>
              <Descriptions.Item label="Excess">
                ${selectedProduct.excess_amount?.toFixed(0)}
              </Descriptions.Item>
              <Descriptions.Item label="Annual Limit">
                {selectedProduct.annual_limit ? `$${selectedProduct.annual_limit}` : 'Unlimited'}
              </Descriptions.Item>
              <Descriptions.Item label="Age Limit">
                {selectedProduct.min_age || 'None'} - {selectedProduct.max_age || 'None'}
              </Descriptions.Item>
              <Descriptions.Item label="Student Discount">
                {selectedProduct.student_discount}%
              </Descriptions.Item>
              <Descriptions.Item label="Family Discount">
                {selectedProduct.family_discount}%
              </Descriptions.Item>
              <Descriptions.Item label="Coverage" span={2}>
                <Space wrap>
                  {selectedProduct.coverage_hospital ? <Tag color="success">Hospital</Tag> : null}
                  {selectedProduct.coverage_dental ? <Tag color="success">Dental</Tag> : null}
                  {selectedProduct.coverage_optical ? <Tag color="success">Optical</Tag> : null}
                  {selectedProduct.coverage_physio ? <Tag color="success">Physio</Tag> : null}
                  {selectedProduct.coverage_extras ? <Tag color="success">Extras</Tag> : null}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Description" span={2}>
                {selectedProduct.description || 'No description'}
              </Descriptions.Item>
            </Descriptions>

            {selectedProduct.features && (
              <div style={{ marginTop: 24 }}>
                <h3>Product Features</h3>
                <List
                  bordered
                  dataSource={
                    typeof selectedProduct.features === 'string'
                      ? JSON.parse(selectedProduct.features || '[]')
                      : selectedProduct.features
                  }
                  renderItem={(item) => (
                    <List.Item>
                      <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />
                      {item}
                    </List.Item>
                  )}
                  locale={{ emptyText: 'No features available' }}
                />
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ProductList;
