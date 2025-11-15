/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./public/**/*.{html,js}", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        blue: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
        },
        gray: {
          50: "#f9fafb",
          100: "#f3f4f6",
          200: "#e5e7eb",
          300: "#d1d5db",
          400: "#9ca3af",
          500: "#6b7280",
          600: "#4b5563",
          700: "#374151",
          800: "#1f2937",
          900: "#111827",
        },
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-in-out",
        "slide-up": "slideUp 0.3s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
      spacing: {
        18: "4.5rem",
        88: "22rem",
      },
      maxWidth: {
        "8xl": "88rem",
        "9xl": "96rem",
      },
      typography: {
        DEFAULT: {
          css: {
            color: "#374151",
            maxWidth: "none",
            p: {
              marginTop: "0.75rem",
              marginBottom: "0.75rem",
            },
            h1: {
              marginTop: "1.5rem",
              marginBottom: "1rem",
            },
            h2: {
              marginTop: "1.25rem",
              marginBottom: "0.75rem",
            },
            h3: {
              marginTop: "1rem",
              marginBottom: "0.5rem",
            },
            h4: {
              marginTop: "0.75rem",
              marginBottom: "0.5rem",
            },
            h5: {
              marginTop: "0.5rem",
              marginBottom: "0.25rem",
            },
            h6: {
              marginTop: "0.5rem",
              marginBottom: "0.25rem",
            },
            table: {
              marginTop: "1rem",
              marginBottom: "1rem",
            },
            "table th": {
              paddingLeft: "0.5rem",
              paddingRight: "0.5rem",
              paddingTop: "0.25rem",
              paddingBottom: "0.25rem",
            },
            "table td": {
              paddingLeft: "0.5rem",
              paddingRight: "0.5rem",
              paddingTop: "0.25rem",
              paddingBottom: "0.25rem",
            },
          },
        },
        sm: {
          css: {
            fontSize: "0.875rem",
            lineHeight: "1.25rem",
          },
        },
      },
    },
  },
  plugins: [require("@tailwindcss/forms")],
};
