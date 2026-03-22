import React from 'react';
import { Result, Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import { t } from '../../i18n';

const Page404: React.FC = () => {
  const navigate = useNavigate();
  return (
    <Result
      status="404"
      title="404"
      subTitle={t.error['404']}
      extra={
        <Button type="primary" onClick={() => navigate('/')}>
          {t.common.back}
        </Button>
      }
    />
  );
};

export default Page404;
