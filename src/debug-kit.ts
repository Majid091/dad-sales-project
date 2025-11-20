interface DebugKitConfig {
  endpoint: string;
}

export const initDebugKit = (config: DebugKitConfig) => {
  console.log('Debug Kit initialized with endpoint:', config.endpoint);

  // Add debug functionality here
  // This can be expanded based on your debugging needs

  // Example: Add global debug helpers
  if (typeof window !== 'undefined') {
    (window as any).debugKit = {
      endpoint: config.endpoint,
      clearCache: () => {
        localStorage.clear();
        sessionStorage.clear();
        console.log('Cache cleared');
      },
      logPerformance: () => {
        console.log('Performance timing:', performance.now());
      }
    };
  }
};
