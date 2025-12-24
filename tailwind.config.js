/** @type {import('tailwindcss').Config} */
export default {
    content: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
      "./*.{js,ts,jsx,tsx}"
    ],
    theme: {
      extend: {
        colors: {
          cyber: {
            50: '#f0f9ff',
            100: '#e0f2fe',
            200: '#bae6fd',
            300: '#7dd3fc',
            400: '#38bdf8',
            500: '#0ea5e9',
            600: '#0284c7',
            700: '#0369a1',
            800: '#075985',
            900: '#0c4a6e',
            950: '#082f49',
            accent: '#f472b6', // Pinkish accent
            success: '#4ade80',
          },
        },
        fontFamily: {
          mono: ['"JetBrains Mono"', 'monospace'],
          sans: ['Inter', 'sans-serif'],
        }
      },
    },
    plugins: [],
  }
