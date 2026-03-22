import React from 'react';
import { Result, Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import { t } from '../../i18n';

const Page403: React.FC = () => {
  const navigate = useNavigate();
  return (
    <Result
      status="403"
      title="403"
      subTitle={t.error['403']}
      extra={
        <Button type="primary" onClick={() => navigate(-1)}>
          {t.common.back}
        </Button>
      }
    />
  );
};

export default Page403;
