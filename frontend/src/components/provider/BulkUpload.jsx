import React, { useState } from 'react';
import { Upload, Button, Card, Alert, Table, Tag, message, Space, Divider } from 'antd';
import { UploadOutlined, DownloadOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import axios from 'axios';
import { getProviderToken } from '../../services/providerAuth';

const { Dragger } = Upload;

const BulkUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [fileList, setFileList] = useState([]);

  const handleDownloadTemplate = () => {
    window.open('/api/provider/template', '_blank');
    message.info('Downloading CSV template...');
  };

  const uploadProps = {
    name: 'file',
    multiple: false,
    accept: '.csv',
    fileList: fileList,
    beforeUpload: (file) => {
      console.log('File selected:', file.name, file.type, file.size);
      setFileList([file]);
      return false; // Prevent auto upload
    },
    onRemove: () => {
      setFileList([]);
    }
  };

  const handleUpload = async () => {
    if (fileList.length === 0) {
      message.error('Please select a CSV file first');
      return;
    }

    const file = fileList[0];
    console.log('Starting upload:', file.name);

    setUploading(true);
    setUploadResult(null);

    try {
      const token = getProviderToken();
      console.log('Token:', token ? 'Present' : 'Missing');

      const formData = new FormData();
      formData.append('file', file);

      console.log('Sending request to /api/provider/bulk-upload');
      const response = await axios.post('/api/provider/bulk-upload', formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      console.log('Response:', response.data);

      if (response.data.success) {
        const { successful, failed } = response.data.data;

        // Show different messages based on result
        if (successful > 0 && failed === 0) {
          // All successful
          message.success(`✓ ${response.data.message}`);
        } else if (successful === 0 && failed > 0) {
          // All failed
          message.error(`✕ ${response.data.message}`);
        } else {
          // Partially successful
          message.warning(`⚠ ${response.data.message}`);
        }

        setUploadResult(response.data.data);
        setFileList([]); // Clear file list
      }
    } catch (error) {
      console.error('Upload error:', error);
      message.error(error.response?.data?.error?.message || 'Upload failed, please check file format');
    } finally {
      setUploading(false);
    }
  };

  const successColumns = [
    {
      title: 'Row',
      dataIndex: 'row',
      key: 'row',
      width: 80
    },
    {
      title: 'Product Name',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: 'Status',
      key: 'status',
      width: 100,
      render: () => (
        <Tag icon={<CheckCircleOutlined />} color="success">
          Success
        </Tag>
      )
    },
    {
      title: 'Product ID',
      dataIndex: 'id',
      key: 'id',
      width: 100
    }
  ];

  const errorColumns = [
    {
      title: 'Row',
      dataIndex: 'row',
      key: 'row',
      width: 80
    },
    {
      title: 'Product Name',
      dataIndex: 'name',
      key: 'name',
      width: 200
    },
    {
      title: 'Status',
      key: 'status',
      width: 100,
      render: () => (
        <Tag icon={<CloseCircleOutlined />} color="error">
          Failed
        </Tag>
      )
    },
    {
      title: 'Error Message',
      dataIndex: 'error',
      key: 'error'
    }
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>Bulk Upload Insurance Products</h2>

      <Card title="Instructions" style={{ marginBottom: 24 }}>
        <ol style={{ marginBottom: 16 }}>
          <li>Click the button below to download the CSV template file</li>
          <li>Fill in product information using Excel or text editor</li>
          <li>Save file as CSV format (UTF-8 encoding)</li>
          <li>Upload the completed CSV file</li>
        </ol>

        <Alert
          message="CSV Format Requirements"
          description={
            <div>
              <p><strong>Required fields:</strong>name (product name), provider (provider name), type (product type), basePremium (base premium)</p>
              <p><strong>Type options:</strong>Hospital (Hospital Cover), Extras (Extras Cover), Combined (Comprehensive Cover)</p>
              <p><strong>Boolean values:</strong>Coverage fields use 1 (yes) or 0 (no)</p>
              <p><strong>Product features:</strong>Use pipe | to separate multiple features, e.g., Private hospital cover|Emergency ambulance|24/7 support</p>
            </div>
          }
          type="info"
          showIcon
          style={{ marginTop: 16 }}
        />

        <Button
          type="primary"
          icon={<DownloadOutlined />}
          onClick={handleDownloadTemplate}
          style={{ marginTop: 16 }}
          size="large"
        >
          Download CSV Template
        </Button>
      </Card>

      <Card title="Upload CSV File">
        <Dragger {...uploadProps} style={{ marginBottom: 16 }}>
          <p className="ant-upload-drag-icon">
            <UploadOutlined style={{ fontSize: 48, color: '#1890ff' }} />
          </p>
          <p className="ant-upload-text">Click or drag CSV file to this area to select</p>
          <p className="ant-upload-hint">
            CSV files only, max 5MB
          </p>
        </Dragger>

        <Button
          type="primary"
          onClick={handleUpload}
          disabled={fileList.length === 0}
          loading={uploading}
          size="large"
          block
          icon={<UploadOutlined />}
        >
          {uploading ? 'Uploading...' : 'Start Upload'}
        </Button>
      </Card>

      {uploadResult && (
        <div style={{ marginTop: 24 }}>
          <Card title="Import Result Statistics">
            <Space size="large">
              <div>
                <div style={{ fontSize: 14, color: '#666' }}>Total</div>
                <div style={{ fontSize: 24, fontWeight: 'bold' }}>{uploadResult.total}</div>
              </div>
              <Divider type="vertical" style={{ height: 60 }} />
              <div>
                <div style={{ fontSize: 14, color: '#52c41a' }}>Success</div>
                <div style={{ fontSize: 24, fontWeight: 'bold', color: '#52c41a' }}>
                  {uploadResult.successful}
                </div>
              </div>
              <Divider type="vertical" style={{ height: 60 }} />
              <div>
                <div style={{ fontSize: 14, color: '#ff4d4f' }}>Failed</div>
                <div style={{ fontSize: 24, fontWeight: 'bold', color: '#ff4d4f' }}>
                  {uploadResult.failed}
                </div>
              </div>
            </Space>
          </Card>

          {uploadResult.successful > 0 && (
            <Card title="Successfully Imported Products" style={{ marginTop: 16 }}>
              <Table
                columns={successColumns}
                dataSource={uploadResult.results}
                rowKey="id"
                pagination={{ pageSize: 10 }}
              />
            </Card>
          )}

          {uploadResult.failed > 0 && (
            <Card title="Failed to Import Products" style={{ marginTop: 16 }}>
              <Table
                columns={errorColumns}
                dataSource={uploadResult.errors}
                rowKey="row"
                pagination={{ pageSize: 10 }}
              />
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default BulkUpload;
