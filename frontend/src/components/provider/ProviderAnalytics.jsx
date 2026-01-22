import React, { useState, useEffect } from 'react';
import { Button, message, Spin, Card, Row, Col, Statistic, Typography, Empty } from 'antd';
import { BarChartOutlined, FileTextOutlined } from '@ant-design/icons';
import axios from 'axios';
import { getProviderToken } from '../../services/providerAuth';
import { Pie, Column, Bar } from '@ant-design/plots';

const { Title, Paragraph } = Typography;

const ProviderAnalytics = () => {
  const [summaryData, setSummaryData] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const token = getProviderToken();
        const response = await axios.get('/api/provider-analytics/summary', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.data.success) {
          setSummaryData(response.data.data);
        } else {
          message.error(response.data.error?.message || 'Failed to fetch analytics data');
        }
      } catch (error) {
        message.error(error.response?.data?.error?.message || 'Failed to fetch analytics data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleGenerateReport = async () => {
    setReportLoading(true);
    setReport(null);
    try {
      const token = getProviderToken();
      const response = await axios.post(
        '/api/provider-analytics/generate-report',
        { summaryData },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      if (response.data.success) {
        setReport(response.data.data.report);
        message.success('Report generated successfully!');
      } else {
        message.error(response.data.error?.message || 'Failed to generate report');
      }
    } catch (error) {
      message.error(error.response?.data?.error?.message || 'Failed to generate report');
    } finally {
      setReportLoading(false);
    }
  };

  // --- Chart Data Processing ---

  const ageChartData = summaryData?.userProfiles
    .map(p => p.age)
    .reduce((acc, age) => {
      const bin = Math.floor(age / 5) * 5;
      const label = `${bin}-${bin + 4}`;
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});

  const budgetChartData = summaryData?.userProfiles
    .map(p => p.monthly_budget)
    .reduce((acc, budget) => {
      const bin = Math.floor(budget / 50) * 50;
      const label = `$${bin}-$${bin + 49}`;
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});

  const productPerformanceData = summaryData?.productPerformance.map(p => ({ name: p.name, count: p.recommendation_count }));

  const userTypeData = summaryData?.userProfiles
    .map(p => p.user_type || 'Unknown')
    .reduce((acc, type) => {
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});

  const extrasNeedsData = summaryData?.userProfiles
    .reduce((acc, profile) => {
      if (profile.need_dental) acc['Dental'] = (acc['Dental'] || 0) + 1;
      if (profile.need_optical) acc['Optical'] = (acc['Optical'] || 0) + 1;
      if (profile.need_physio) acc['Physio'] = (acc['Physio'] || 0) + 1;
      return acc;
    }, {});

  // --- Chart Configurations ---

  const pieChartConfig = (data) => ({
    appendPadding: 10,
    data: Object.entries(data).map(([type, value]) => ({ type, value })),
    angleField: 'value',
    colorField: 'type',
    radius: 0.8,
    label: {
      type: 'inner',
      offset: '-50%',
      content: '{value} ({percentage})',
      style: {
        textAlign: 'center',
        fontSize: 14
      }
    },
    interactions: [{ type: 'element-selected' }]
  });

  if (loading) {
    return <Spin size="large" tip="Loading analytics data..." />;
  }

  if (!summaryData || summaryData.totalRecommendations === 0) {
    return <Empty description="Not enough data for analysis. Please wait for your products to be recommended by users." />;
  }

  return (
    <div>
      <Title level={2}>Data Insights</Title>
      <Row gutter={[16, 16]}>
        <Col span={8}>
          <Card>
            <Statistic title="Total Recommendations" value={summaryData.totalRecommendations} prefix={<BarChartOutlined />} />
          </Card>
        </Col>
        <Col span={16}>
          <Card>
            <Statistic title="Top Product" value={summaryData.topProduct.name} />
            <Paragraph>Recommended {summaryData.topProduct.recommendation_count} times</Paragraph>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card title="Product Recommendation Distribution">
            <Column data={productPerformanceData} xField='name' yField='count' />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="Popular Extras Service Needs">
            <Bar data={Object.entries(extrasNeedsData).map(([type, value]) => ({ type, value }))} xField='value' yField='type' seriesField='type' />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={8}>
          <Card title="User Type Distribution">
            <Pie {...pieChartConfig(userTypeData)} />
          </Card>
        </Col>
        <Col span={8}>
          <Card title="Target User Age Distribution">
            <Pie {...pieChartConfig(ageChartData)} />
          </Card>
        </Col>
        <Col span={8}>
          <Card title="Budget Distribution">
            <Column data={Object.entries(budgetChartData).map(([type, value]) => ({ type, value }))} xField='type' yField='value' />
          </Card>
        </Col>
      </Row>

      <Card style={{ marginTop: 16 }}>
        <Title level={3}>AI Business Insights Report</Title>
        <Paragraph>Based on existing data, let AI analyze market trends, user profiles and product strategies for you.</Paragraph>
        <Button
          type="primary"
          icon={<FileTextOutlined />}
          onClick={handleGenerateReport}
          loading={reportLoading}
          disabled={!summaryData}
        >
          Generate Report Now
        </Button>

        {reportLoading && <Spin tip="AI is analyzing data and writing report..." style={{ marginTop: 20, display: 'block' }} />}

        {report && (
          <Card style={{ marginTop: 20, whiteSpace: 'pre-wrap', background: '#f0f2f5' }}>
            <Paragraph>{report}</Paragraph>
          </Card>
        )}
      </Card>
    </div>
  );
};

export default ProviderAnalytics;
