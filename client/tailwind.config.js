import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'primary-fixed': '#dae2fd',
        'on-primary-fixed': '#131b2e',
        'on-primary-fixed-variant': '#3f465c',
        'on-error': '#ffffff',
        'on-tertiary': '#ffffff',
        'on-secondary-container': '#006f66',
        'tertiary-fixed': '#fcdeb5',
        'on-surface': '#191c1e',
        background: '#f7f9fb',
        'secondary-fixed': '#89f5e7',
        surface: '#f7f9fb',
        'inverse-surface': '#2d3133',
        'surface-container-high': '#e6e8ea',
        'surface-bright': '#f7f9fb',
        'outline-variant': '#c6c6cd',
        primary: '#000000',
        'on-surface-variant': '#45464d',
        'on-secondary-fixed': '#00201d',
        outline: '#76777d',
        'surface-tint': '#565e74',
        error: '#ba1a1a',
        'inverse-primary': '#bec6e0',
        'inverse-on-surface': '#eff1f3',
        'secondary-fixed-dim': '#6bd8cb',
        'on-tertiary-container': '#98805d',
        'secondary-container': '#86f2e4',
        'tertiary-fixed-dim': '#dec29a',
        'surface-container': '#eceef0',
        'on-secondary-fixed-variant': '#005049',
        tertiary: '#000000',
        'on-error-container': '#93000a',
        'surface-container-lowest': '#ffffff',
        'on-tertiary-fixed-variant': '#574425',
        'primary-fixed-dim': '#bec6e0',
        'on-tertiary-fixed': '#271901',
        'tertiary-container': '#271901',
        'on-background': '#191c1e',
        'surface-dim': '#d8dadc',
        'primary-container': '#131b2e',
        'on-secondary': '#ffffff',
        secondary: '#006a61',
        'error-container': '#ffdad6',
        'surface-container-highest': '#e0e3e5',
        'on-primary-container': '#7c839b',
        'surface-variant': '#e0e3e5',
        'surface-container-low': '#f2f4f6',
        'on-primary': '#ffffff'
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg: '0.5rem',
        xl: '0.75rem',
        full: '9999px'
      },
      spacing: {
        'space-md': '1rem',
        gutter: '0.75rem',
        'space-xs': '0.25rem',
        'space-sm': '0.5rem',
        'space-lg': '1.5rem',
        'space-xl': '2rem',
        margin: '1rem'
      },
      fontFamily: {
        'headline-lg': ['Plus Jakarta Sans', 'sans-serif'],
        'headline-md': ['Plus Jakarta Sans', 'sans-serif'],
        'headline-sm': ['Plus Jakarta Sans', 'sans-serif'],
        'title-md': ['Plus Jakarta Sans', 'sans-serif'],
        'body-lg': ['Manrope', 'sans-serif'],
        'body-md': ['Manrope', 'sans-serif'],
        'body-sm': ['Manrope', 'sans-serif'],
        'label-lg': ['Manrope', 'sans-serif'],
        'label-md': ['Manrope', 'sans-serif'],
        'label-sm': ['Manrope', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      fontSize: {
        'headline-lg': ['28px', { lineHeight: '36px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'headline-md': ['22px', { lineHeight: '28px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'headline-sm': ['18px', { lineHeight: '24px', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '22px', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '24px', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'body-sm': ['12px', { lineHeight: '16px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', fontWeight: '600' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.02em', fontWeight: '600' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.04em', fontWeight: '600' }]
      }
    }
  },
  plugins: [forms]
};
