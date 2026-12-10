import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";
import { CalendarDays, Info } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { useEmbedMode } from "../lib/embed";
import { useStoragePersistent } from "../lib/storage";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-background px-4 py-16">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">페이지를 찾을 수 없어요</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          주소가 잘못되었거나 페이지가 이동되었어요.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            처음으로
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-background px-4 py-16">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          페이지를 불러오지 못했어요
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          문제가 생겼어요. 다시 시도하거나 처음 화면으로 돌아가 주세요.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            다시 시도
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            처음으로
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "리민이의 시간표 비교하기" },
      {
        name: "description",
        content:
          "수강신청 전 강의 후보를 입력하고 최대 5개의 시간표 안을 만들어 나란히 비교하세요.",
      },
      { name: "author", content: "리민" },
      { property: "og:title", content: "리민이의 시간표 비교하기" },
      {
        property: "og:description",
        content:
          "수강신청 전 강의 후보를 입력하고 최대 5개의 시간표 안을 만들어 나란히 비교하세요.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "리민이의 시간표 비교하기" },
      {
        name: "twitter:description",
        content:
          "수강신청 전 강의 후보를 입력하고 최대 5개의 시간표 안을 만들어 나란히 비교하세요.",
      },
      {
        property: "og:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/CyMargtVHpcVVZN1ZmJ0H59zoTs2/social-images/social-1783646250222-리민이_1대1.webp",
      },
      {
        name: "twitter:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/CyMargtVHpcVVZN1ZmJ0H59zoTs2/social-images/social-1783646250222-리민이_1대1.webp",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

const NAV = [
  { to: "/courses", label: "강의 후보" },
  { to: "/plans", label: "시간표 만들기" },
  { to: "/compare", label: "비교하기" },
] as const;

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const shellRef = useRef<HTMLDivElement>(null);
  useEmbedMode(shellRef);
  const persistent = useStoragePersistent();

  return (
    <QueryClientProvider client={queryClient}>
      {/* iframe 안에서는 min-h-screen 을 쓰지 않아야 높이가 내용에 딱 맞게 줄어듭니다 */}
      <div
        ref={shellRef}
        className="app-shell min-h-screen bg-background text-foreground embedded:min-h-0"
      >
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
            <Link to="/" className="flex min-w-0 items-center gap-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
                <CalendarDays className="h-4 w-4" />
              </span>
              <span className="truncate text-sm font-bold tracking-tight sm:text-base">
                리민이의 시간표 비교하기
              </span>
            </Link>
            <nav className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 text-sm">
              {NAV.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground sm:px-3"
                  activeProps={{
                    className:
                      "whitespace-nowrap rounded-md px-2.5 py-1.5 sm:px-3 text-primary font-semibold bg-primary/10",
                  }}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>

        {persistent === false && (
          <div className="border-b border-border bg-muted">
            <p className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2 text-xs text-muted-foreground sm:px-6">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />이 브라우저에서는 데이터 저장이 막혀
              있어 임시로 동작해요. 새로고침하거나 창을 닫으면 입력한 내용이 사라져요.
            </p>
          </div>
        )}

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 embedded:py-5 embedded:sm:py-6">
          <Outlet />
        </main>
      </div>
    </QueryClientProvider>
  );
}
