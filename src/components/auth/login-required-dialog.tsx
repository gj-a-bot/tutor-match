"use client";

import { createContext, useCallback, useContext, useState } from "react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type LoginRequiredContextValue = {
  openLogin: (redirectPath?: string) => void;
};

const LoginRequiredContext = createContext<LoginRequiredContextValue | null>(null);

export function LoginRequiredProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [redirect, setRedirect] = useState("/");

  const openLogin = useCallback((redirectPath = "/") => {
    setRedirect(redirectPath.startsWith("/") ? redirectPath : "/");
    setOpen(true);
  }, []);

  return (
    <LoginRequiredContext.Provider value={{ openLogin }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent sheet className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>请先登录 / 注册</DialogTitle>
            <DialogDescription>
              登录后即可发布需求、浏览大学生、联系平台客服撮合。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Link
              href={`/auth/login?redirect=${encodeURIComponent(redirect)}`}
              className="w-full"
              onClick={() => setOpen(false)}
            >
              <Button variant="brand" className="w-full h-12 text-base">
                登录
              </Button>
            </Link>
            <Link
              href={`/auth/register?redirect=${encodeURIComponent(redirect)}`}
              className="w-full"
              onClick={() => setOpen(false)}
            >
              <Button variant="outline" className="w-full h-11">
                注册新账号
              </Button>
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </LoginRequiredContext.Provider>
  );
}

export function useLoginRequired() {
  const ctx = useContext(LoginRequiredContext);
  if (!ctx) {
    throw new Error("useLoginRequired must be used within LoginRequiredProvider");
  }
  return ctx;
}
