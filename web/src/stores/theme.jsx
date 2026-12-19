import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useTheme = create(
    persist(
        (set) => ({
            theme: 'light',
            toggleTheme: () =>
                set((state) => {
                    const newTheme = state.theme === 'dark' ? 'light' : 'dark';
                    if (newTheme === 'dark') {
                        document.documentElement.classList.add('dark');
                    } else {
                        document.documentElement.classList.remove('dark');
                    }
                    return { theme: newTheme };
                }),
            setTheme: (theme) => {
                if (theme === 'dark') {
                    document.documentElement.classList.add('dark');
                } else {
                    document.documentElement.classList.remove('dark');
                }
                set({ theme });
            },
            initTheme: () => {
                const storedTheme = localStorage.getItem('theme-storage');
                if (storedTheme) {
                    const { state } = JSON.parse(storedTheme);
                    if (state.theme === 'dark') {
                        document.documentElement.classList.add('dark');
                    } else {
                        document.documentElement.classList.remove('dark');
                    }
                } else {
                    document.documentElement.classList.remove('dark');
                    set({ theme: 'light' });
                }
            }
        }),
        {
            name: 'theme-storage',
        }
    )
);
