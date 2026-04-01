import React from 'react'
import { Result, Button } from 'antd'
import { useNavigate } from 'react-router-dom'
import { t } from '../../i18n'

const Page404: React.FC = () => {
  const navigate = useNavigate()
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#F8F5F0',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Art Deco Background */}
      <div
        style={{
          position: 'absolute',
          top: '-100px',
          right: '-100px',
          width: '500px',
          height: '500px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(179, 25, 58, 0.06) 0%, transparent 70%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-150px',
          left: '-150px',
          width: '600px',
          height: '600px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(201, 169, 110, 0.08) 0%, transparent 70%)',
        }}
      />

      {/* Large decorative number */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: '300px',
          fontWeight: 700,
          color: '#B3193A',
          opacity: 0.03,
          lineHeight: 1,
          userSelect: 'none',
          pointerEvents: 'none',
        }}
      >
        404
      </div>

      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
        <Result
          status="404"
          title={
            <span
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 72,
                fontWeight: 700,
                color: '#B3193A',
                letterSpacing: '-0.02em',
              }}
            >
              404
            </span>
          }
          subTitle={
            <span
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: 16,
                color: '#5C5C5C',
              }}
            >
              {t.error['404']}
            </span>
          }
          extra={
            <Button
              type="primary"
              onClick={() => navigate('/')}
              style={{
                background: '#B3193A',
                borderColor: '#B3193A',
                borderRadius: 6,
                height: 40,
                paddingInline: 32,
                fontWeight: 500,
              }}
            >
              {t.common.back}
            </Button>
          }
        />
      </div>
    </div>
  )
}

export default Page404
