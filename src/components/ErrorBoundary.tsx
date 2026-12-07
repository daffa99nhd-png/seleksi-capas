import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import type { FirestoreErrorInfo } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  details: string | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      details: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'Terjadi gangguan saat memuat atau memproses data portal.';
    let details: string | null = error.message || null;

    try {
      const parsed = JSON.parse(error.message) as FirestoreErrorInfo;
      if (parsed && parsed.operationType && parsed.error) {
        message = 'Akses ke Cloud Firestore ditolak atau gagal diverifikasi.';
        details = `${parsed.operationType.toUpperCase()} (${parsed.path || '-'}): ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }

    return {
      hasError: true,
      message,
      details,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '', details: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF5F5] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 border-t-4 border-t-[#D71920] shadow-lg p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-[#D71920] flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-extrabold text-[#D71920]">
                Gangguan Sistem Portal Paskibra
              </h1>
              <p className="text-sm text-neutral-700">{this.state.message}</p>
              {this.state.details && (
                <p className="text-xs font-mono text-neutral-500 bg-neutral-50 border border-neutral-200 rounded-lg p-2.5 break-words">
                  {this.state.details}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Muat Ulang Tampilan</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
