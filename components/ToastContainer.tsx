"use client";

import React from "react";
import type { ToastMessage } from "@/types/campus";

interface ToastContainerProps {
  toasts: ToastMessage[];
}

export function ToastContainer({ toasts }: ToastContainerProps) {
  return (
    <div id="toast-container" className="toast-container">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast ${toast.type}`}
          style={
            toast.leaving
              ? {
                  opacity: 0,
                  transform: "translateX(100%)",
                  transition: "all 0.3s ease",
                }
              : undefined
          }
        >
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
