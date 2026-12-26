import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],

    theme: {
        extend: {
            colors: {
                'zen-navy': '#0F2137',
                'zen-navy-light': '#17304D',
                'zen-cyan': '#0891B2',
                'zen-cyan-hover': '#0E7490',
                'zen-surface': '#F1F5F9',
            },
            fontFamily: {
                sans: ['"Be Vietnam Pro"', '"Inter"', ...defaultTheme.fontFamily.sans],
            },
        },
    },

    plugins: [forms],
};
