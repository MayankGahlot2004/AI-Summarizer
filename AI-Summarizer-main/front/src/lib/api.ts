const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL && typeof window !== "undefined") {
  // Surface a clear signal during local dev / misconfiguration rather than
  // silently failing every request.
  console.error(
    "NEXT_PUBLIC_API_URL is not set. Add it to your frontend environment variables."
  );
}

export type ApiUser = { id: string; name: string; email: string };

export type Summary = {
  _id: string;
  text: string;
  fileName?: string;
  createdAt: string;
};

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

function setToken(token: string) {
  localStorage.setItem("token", token);
}

function setUser(user: ApiUser) {
  localStorage.setItem("user", JSON.stringify(user));
}

function getUser(): ApiUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("user");
  return raw ? JSON.parse(raw) : null;
}

function clearAuth() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (!API_URL) {
    throw new ApiError(
      "The app is not configured correctly (missing API URL).",
      0
    );
  }

  const token = getToken();
  const headers: HeadersInit = {
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData)) {
    (headers as Record<string, string>)["Content-Type"] = "application/json";
  }
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // response wasn't JSON; keep the generic message
    }
    throw new ApiError(message, res.status);
  }

  return res.json();
}

export const api = {
  async register(name: string, email: string, password: string) {
    const data = await request<{ token: string; user: ApiUser }>(
      "/api/auth/signup",
      { method: "POST", body: JSON.stringify({ name, email, password }) }
    );
    setToken(data.token);
    setUser(data.user);
    return data;
  },

  async login(email: string, password: string) {
    const data = await request<{ token: string; user: ApiUser }>(
      "/api/auth/login",
      { method: "POST", body: JSON.stringify({ email, password }) }
    );
    setToken(data.token);
    setUser(data.user);
    return data;
  },

  logout() {
    clearAuth();
  },

  isAuthenticated() {
    return !!getToken();
  },

  currentUser() {
    return getUser();
  },

  async uploadPdf(file: File) {
    const formData = new FormData();
    formData.append("pdf", file);
    return request<{
      summary: string;
      wordCount: number;
      estimatedReadingTime: string;
      summaryId: string;
      createdAt: string;
      fileName: string;
    }>("/api/summarize/uploadpdf", { method: "POST", body: formData });
  },

  async getHistory() {
    return request<{ summaries: Summary[] }>("/api/summarize/history");
  },

  async downloadSummary(
    format: "pdf" | "txt",
    opts: { summaryId?: string; summary?: string }
  ) {
    if (!API_URL) throw new ApiError("Missing API URL", 0);
    const token = getToken();
    const res = await fetch(`${API_URL}/api/summarize/download-summary`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ format, ...opts }),
    });
    if (!res.ok) {
      let message = "Download failed";
      try {
        const data = await res.json();
        if (data?.error) message = data.error;
      } catch {}
      throw new ApiError(message, res.status);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `summary.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};

export { ApiError };
