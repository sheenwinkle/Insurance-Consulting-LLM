import React, { useEffect, useState } from 'react';
import {
  Layout,
  Card,
  Row,
  Col,
  List,
  Checkbox,
  Button,
  Space,
  message,
  Table,
  Typography,
  InputNumber,
  Select,
  Empty,
  Spin,
  Tag
} from 'antd';
import { listProducts, compareProducts } from '../services/api';
import { getToken } from '../services/auth';

const { Header, Content } = Layout;
const { Paragraph, Text } = Typography;

export default function Compare() {
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState([]); // product IDs
  const [compareData, setCompareData] = useState(null);

  // filters
  const [type, setType] = useState(undefined);
  const [minPrice, setMinPrice] = useState(undefined);
  const [maxPrice, setMaxPrice] = useState(undefined);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = {};
      if (type) params.type = type;
      if (minPrice != null) params.minPrice = minPrice;
      if (maxPrice != null) params.maxPrice = maxPrice;
      const resp = await listProducts(params);
      if (resp?.success) setProducts(resp.data || []);
      else message.error(resp?.message || 'Failed to load products');
    } catch (e) {
      message.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // small guard: ensure token exists (route is already protected, but harmless)
    if (!getToken()) return;
    fetchProducts();
  }, []);

  const onToggleSelect = (checked, id) => {
    setSelected((prev) =>
      checked
        ? [...new Set([...prev, id])].slice(0, 4) // cap at 4
        : prev.filter((x) => x !== id)
    );
  };

  const onCompare = async () => {
    try {
      if (selected.length < 2) {
        return message.warning('Select at least two products to compare');
      }
      const resp = await compareProducts(selected);
      if (resp.success) {
        setCompareData(resp.data);
      } else {
        message.error(resp.message || 'Comparison failed');
      }
    } catch (e) {
      message.error('Comparison failed');
    }
  };

  const clearSelection = () => {
    setSelected([]);
    setCompareData(null);
  };

  const tableColumns = [
    { title: 'Provider', dataIndex: 'provider' },
    { title: 'Product', dataIndex: 'name' },
    { title: 'Monthly Premium', dataIndex: 'monthlyPremium' },
    { title: 'Age Range', dataIndex: 'ageRange' },
    { title: 'Hospital', dataIndex: 'hospital' },
    { title: 'Dental', dataIndex: 'dental' },
    { title: 'Optical', dataIndex: 'optical' },
    { title: 'Physio', dataIndex: 'physio' },
    { title: 'Waiting (General/Dental)', dataIndex: 'waiting' },
    { title: 'Annual Limit', dataIndex: 'annualLimit' },
    { title: 'Discounts', dataIndex: 'discounts' },
    { title: 'Excess', dataIndex: 'excess' },
    { title: 'Key Features', dataIndex: 'features' }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ color: '#fff', fontWeight: 600 }}>
        Side-by-Side Insurance Comparison
      </Header>

      <Content style={{ padding: 16 }}>
        {/* Filters */}
        <Card title="Filters">
          <Space wrap>
            <Select
              allowClear
              placeholder="Type (Basic / Standard / Comprehensive)"
              style={{ width: 320 }}
              value={type}
              onChange={setType}
              options={[
                { label: 'Basic', value: 'Basic' },
                { label: 'Standard', value: 'Standard' },
                { label: 'Comprehensive', value: 'Comprehensive' }
              ]}
            />
            <InputNumber placeholder="Min monthly premium" min={0} value={minPrice} onChange={setMinPrice} />
            <InputNumber placeholder="Max monthly premium" min={0} value={maxPrice} onChange={setMaxPrice} />
            <Button onClick={fetchProducts}>Search</Button>
            <Button
              onClick={() => {
                setType(undefined);
                setMinPrice(undefined);
                setMaxPrice(undefined);
                fetchProducts();
              }}
            >
              Reset
            </Button>
          </Space>
        </Card>

        <Row gutter={[16, 16]} style={{ marginTop: 12 }}>
          {/* Left: pick products */}
          <Col xs={24} md={10}>
            <Card title="Pick 2-4 products">
              {loading ? (
                <Spin />
              ) : products.length === 0 ? (
                <Empty description="No products found" />
              ) : (
                <List
                  dataSource={products}
                  renderItem={(item) => (
                    <List.Item
                      actions={[
                        <Checkbox
                          key={item.id}
                          checked={selected.includes(item.id)}
                          onChange={(e) => onToggleSelect(e.target.checked, item.id)}
                        >
                          Compare
                        </Checkbox>
                      ]}
                    >
                      <List.Item.Meta
                        title={
                          <Space>
                            <Text strong>{item.provider}</Text>
                            <span>·</span>
                            <Text>{item.name}</Text>
                          </Space>
                        }
                        description={
                          <Space wrap>
                            <Tag color="blue">$ {item.base_premium}/mo</Tag>
                            {item.type && <Tag>{item.type}</Tag>}
                            {(item.min_age != null && item.max_age != null) && (
                              <Tag>Age {item.min_age}-{item.max_age}</Tag>
                            )}
                          </Space>
                        }
                      />
                    </List.Item>
                  )}
                />
              )}

              <Space style={{ marginTop: 12 }}>
                <Button type="primary" onClick={onCompare} disabled={selected.length < 2}>
                  Compare (up to 4)
                </Button>
                <Button onClick={clearSelection}>Clear Selection</Button>
              </Space>
            </Card>
          </Col>

          {/* Right: result table */}
          <Col xs={24} md={14}>
            <Card title="Comparison Result">
              {compareData ? (
                <>
                  <Table
                    pagination={false}
                    dataSource={compareData.products.map((p) => ({
                      key: p.id,
                      provider: p.provider,
                      name: p.name,
                      monthlyPremium: p.monthlyPremium,
                      ageRange: p.ageRange,
                      hospital: p.coverage.hospital ? 'Yes' : 'No',
                      dental: p.coverage.dental ? 'Yes' : 'No',
                      optical: p.coverage.optical ? 'Yes' : 'No',
                      physio: p.coverage.physio ? 'Yes' : 'No',
                      waiting: `${p.waiting.general}/${p.waiting.dental}`,
                      annualLimit: p.annualLimit,
                      discounts: `Student: ${p.discounts.student}  Family: ${p.discounts.family}`,
                      excess: p.excess,
                      features: (p.features || []).slice(0, 3).join(', ')
                    }))}
                    columns={tableColumns}
                  />
                  <Paragraph style={{ marginTop: 12 }}>
                    <strong>Summary: </strong>
                    Cheapest: {compareData.summary?.cheapest} ·
                    Most comprehensive: {compareData.summary?.mostComprehensive}
                  </Paragraph>
                </>
              ) : (
                <Paragraph>Select 2�? products on the left and click “Compare�?</Paragraph>
              )}
            </Card>
          </Col>
        </Row>
      </Content>
    </Layout>
  );
}

