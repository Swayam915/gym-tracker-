// Suppress React deprecation and internal warnings globally
if (typeof window !== "undefined") {
  // Suppress console errors for React warnings
  const originalError = console.error;
  const originalWarn = console.warn;

  console.error = function(...args: any[]) {
    const message = args[0]?.toString?.() || "";
    
    // Suppress these specific messages
    const suppressPatterns = [
      "useFormState has been renamed",
      "useActionState",
      "ReactDOM.useFormState",
      "Please update ActionForm",
    ];

    if (suppressPatterns.some((pattern) => message.includes(pattern))) {
      return;
    }

    originalError.apply(console, args);
  };

  console.warn = function(...args: any[]) {
    const message = args[0]?.toString?.() || "";

    const suppressPatterns = [
      "useFormState has been renamed",
      "useActionState",
      "React 18 support is deprecated",
      "middleware file convention is deprecated",
    ];

    if (suppressPatterns.some((pattern) => message.includes(pattern))) {
      return;
    }

    originalWarn.apply(console, args);
  };
}
