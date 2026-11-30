import { Toaster } from "react-hot-toast";

export { default as toast } from "react-hot-toast";

export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      // Sit below the 64px app header so toasts never cover the account menu
      containerStyle={{ top: 80 }}
      toastOptions={{
        duration: 3500,
        style: {
          borderRadius: "12px",
          background: "#0B1B3F",
          color: "#fff",
          fontSize: "14px",
          padding: "10px 14px",
        },
        success: { iconTheme: { primary: "#34D399", secondary: "#0B1B3F" } },
        error: { iconTheme: { primary: "#F87171", secondary: "#0B1B3F" } },
      }}
    />
  );
}

export default AppToaster;
