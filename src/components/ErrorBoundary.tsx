import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function getFriendlyErrorMessage(error: Error): string {
  const raw = error.message || '';
  if (raw.includes('Quota exceeded')) {
    return 'Достигнут дневной лимит облачного хранилища. Лимит обновится завтра.';
  }
  if (raw.includes('Missing or insufficient permissions')) {
    return 'Нет доступа к данным аккаунта. Попробуйте перезагрузить страницу или войти заново.';
  }
  return 'Произошла ошибка при работе с данными. Перезагрузите приложение.';
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: getFriendlyErrorMessage(error),
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[#0A0A0A] px-5 text-[#F5F5F5]">
          <div className="w-full max-w-sm rounded-2xl border border-white/[0.08] bg-[#191919] p-6 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#F05252]/30 bg-[#F05252]/10 text-[#F05252]">
              <AlertTriangle className="h-6 w-6" strokeWidth={2} />
            </div>
            <h1 className="text-base font-bold text-[#F5F5F5]">
              Что-то пошло не так
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#10E881] text-sm font-bold text-[#07120C] transition-colors hover:bg-[#0CCF72] active:scale-[0.98]"
            >
              <RefreshCw className="h-4 w-4" strokeWidth={2.5} />
              <span>Обновить</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
