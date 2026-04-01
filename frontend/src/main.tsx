import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import './styles/global.css'
import App from './App'

dayjs.locale('zh-cn')

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          // Warm Editorial color scheme
          colorPrimary: '#B3193A',
          colorSuccess: '#52c41a',
          colorWarning: '#faad14',
          colorError: '#ff4d4f',
          colorInfo: '#999999',
          colorTextBase: '#1A1A1A',
          colorBgBase: '#F8F5F0',
          colorBgContainer: '#FFFFFF',
          colorBgElevated: '#FDFCFB',
          colorBgLayout: '#F8F5F0',
          colorBorder: 'rgba(26, 26, 26, 0.12)',
          colorBorderSecondary: 'rgba(26, 26, 26, 0.08)',
          borderRadius: 6,
          borderRadiusLG: 12,
          borderRadiusSM: 4,
          fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
          fontSize: 14,
          lineHeight: 1.6,
          controlHeight: 40,
          controlHeightLG: 48,
          controlHeightSM: 32,
        },
        components: {
          Layout: {
            siderBg: '#FFFFFF',
            headerBg: '#FFFFFF',
            bodyBg: '#F8F5F0',
            textColor: '#1A1A1A',
            textColorSecondary: '#5C5C5C',
          },
          Menu: {
            darkItemBg: 'transparent',
            darkItemSelectedBg: 'rgba(179, 25, 58, 0.08)',
            darkItemHoverBg: 'rgba(179, 25, 58, 0.06)',
            darkItemColor: '#5C5C5C',
            darkItemSelectedColor: '#B3193A',
            itemBorderRadius: 6,
            itemMarginInline: 12,
            itemPaddingInline: 16,
          },
          Button: {
            primaryShadow: '0 2px 8px rgba(179, 25, 58, 0.2)',
            defaultShadow: 'none',
            defaultBorderColor: 'rgba(26, 26, 26, 0.12)',
            defaultColor: '#5C5C5C',
            borderRadius: 6,
          },
          Card: {
            colorBgContainer: '#FFFFFF',
            colorBorderSecondary: 'rgba(26, 26, 26, 0.08)',
            borderRadiusLG: 10,
            paddingLG: 24,
          },
          Input: {
            colorBgContainer: '#FAF8F5',
            activeBorderColor: '#B3193A',
            hoverBorderColor: '#B3193A',
            borderRadius: 6,
            paddingBlock: 8,
            paddingInline: 12,
          },
          Select: {
            colorBgContainer: '#FAF8F5',
            colorBgElevated: '#FFFFFF',
            optionSelectedBg: 'rgba(179, 25, 58, 0.08)',
            borderRadius: 6,
          },
          Table: {
            colorBgContainer: 'transparent',
            headerBg: '#F5F0E8',
            headerColor: '#1A1A1A',
            rowHoverBg: 'rgba(179, 25, 58, 0.04)',
            borderColor: 'rgba(26, 26, 26, 0.08)',
          },
          Modal: {
            contentBg: '#FFFFFF',
            headerBg: '#FFFFFF',
            borderRadiusLG: 12,
          },
          Dropdown: {
            colorBgElevated: '#FFFFFF',
            controlItemBgHover: 'rgba(179, 25, 58, 0.08)',
            controlItemBgActive: 'rgba(179, 25, 58, 0.12)',
          },
          Tag: {
            defaultBg: 'transparent',
            defaultBorderColor: 'rgba(26, 26, 26, 0.12)',
          },
          Tooltip: {
            colorBgSpotlight: '#FFFFFF',
            colorTextLightSolid: '#1A1A1A',
          },
          Avatar: {
            colorBgContainer: 'rgba(179, 25, 58, 0.08)',
            colorText: '#B3193A',
          },
          Message: {
            contentBg: '#FFFFFF',
          },
        },
      }}
    >
      <App />
    </ConfigProvider>
  </React.StrictMode>
)
