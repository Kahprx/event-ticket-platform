import { Component } from "react";

export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Application render error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-paper px-5 py-12">
          <section className="card w-full max-w-lg p-7 text-center">
            <h1 className="font-display text-xl font-extrabold text-ink-900">Trang gặp sự cố</h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              Dữ liệu trang không tải đúng. Hãy tải lại trang; trạng thái đơn hàng vẫn được lưu trên máy chủ.
            </p>
            <button type="button" onClick={() => window.location.reload()} className="btn btn-primary btn-sm mt-5">
              Tải lại trang
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
