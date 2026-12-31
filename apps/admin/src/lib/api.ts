const BASE = "/api";
const TOKEN_KEY = "bc_admin_token";
const USER_KEY = "bc_admin_user";
const ROLE_KEY = "bc_admin_role";
const AVATAR_KEY = "bc_admin_avatar";

if (typeof localStorage !== "undefined") localStorage.removeItem(TOKEN_KEY);

export const getToken = () => "";
export const setToken = (_t: string) => localStorage.removeItem(TOKEN_KEY);
export const getAdminUser = () => localStorage.getItem(USER_KEY) || "";
export const setAdminUser = (u: string) => (u ? localStorage.setItem(USER_KEY, u) : localStorage.removeItem(USER_KEY));
export const getAdminRole = () => localStorage.getItem(ROLE_KEY) || "";
export const setAdminRole = (r: string) => (r ? localStorage.setItem(ROLE_KEY, r) : localStorage.removeItem(ROLE_KEY));
export const getAdminAvatar = () => localStorage.getItem(AVATAR_KEY) || "";
export const setAdminAvatar = (a: string) => (a ? localStorage.setItem(AVATAR_KEY, a) : localStorage.removeItem(AVATAR_KEY));

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  code?: number;
}

export async function request<T = any>(path: string, opts: RequestInit = {}): Promise<ApiResponse<T>> {
  const isFormData = typeof FormData !== "undefined" && opts.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(opts.headers as Record<string, string>),
  };
  const token = getToken();
  if (token) headers.Authorization = "Bearer " + token;

  const res = await fetch(BASE + path, { ...opts, headers, credentials: "include" });
  const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;

  if (res.status === 401) {
    setToken("");
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
  }

  if (!res.ok) {
    const message = res.status === 403 ? "当前账户无权执行该操作" : json?.message || `HTTP ${res.status}`;
    if (res.status === 403 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("admin:forbidden", { detail: message }));
    }
    throw new Error(message);
  }
  if (!json) throw new Error("后端返回为空");
  return json;
}

export interface Post {
  id: number;
  slug: string;
  title: string;
  description: string;
  content: string;
  htmlContent: string;
  cover: string;
  date: string;
  status: string;
  visibility?: string;
  categoryId?: number;
  views: number;
  tags: string[];
  fileUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Moment {
  id: number;
  slug: string;
  content: string;
  htmlContent: string;
  date: string;
  images: string[];
  userId?: number;
  status: "DRAFT" | "PUBLISHED" | string;
  visibility: "PUBLIC" | "PRIVATE" | string;
  createdAt?: string;
}

export interface Tag {
  id: number;
  name: string;
  status: string;
  requestedBy?: number;
  approvedBy?: number;
  reviewNote?: string;
  createdAt?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  parentId?: number | null;
  path: string;
  depth: number;
  sort: number;
}

export interface Project {
  id: number;
  projectId: string;
  name: string;
  description: string;
  icon: string;
  githubUrl: string;
  tags: string[];
  sortOrder?: number;
  visibility?: string;
  createdAt?: string;
}

export interface SiteConfigItem {
  id: number;
  configKey: string;
  configValue: string;
  description: string;
  updatedAt: string;
}

export interface GalleryPhoto {
  id: number;
  albumId: number;
  url: string;
  thumbUrl: string;
  standardUrl: string;
  originalUrl: string;
  caption: string;
  weight: number;
  width: number;
  height: number;
  bytes: number;
  mime: string;
  status: string;
  reportCount: number;
}

export interface GalleryAlbum {
  id: number;
  albumId: string;
  userId: number;
  title: string;
  description: string;
  visibility: "PUBLIC" | "PASSWORD" | "PRIVATE" | string;
  hasPassword: boolean;
  status: string;
  photoCount: number | null;
  coverThumbUrl: string | null;
  coverStandardUrl: string | null;
  coverBlurUrl: string | null;
  locked?: boolean;
  isOwner?: boolean;
  hidePhotoCount?: boolean;
  ownerLabel?: string | null;
  grantExpiresAt?: number | null;
  reportCount: number;
  photos?: GalleryPhoto[];
}

export interface PresignResult {
  key: string;
  uploadUrl: string;
  publicUrl: string;
  expiresAt: number;
}

export const api = {
  get: <T = any>(path: string) => request<T>(path),

  login: (username: string, password: string) =>
    request<{
      token: string;
      username: string;
      role: string;
      avatar?: string;
      requires2fa?: boolean;
      challengeToken?: string;
      totpSetupRequired?: boolean;
    }>("/auth/login?cookie=true&adminCookie=true", {
      method: "POST",
      credentials: "include",
      body: JSON.stringify({ username, password }),
    }),

  verify2fa: (challengeToken: string, code: string) =>
    request<{ token: string; username: string; role: string; avatar?: string }>("/auth/2fa/verify", {
      method: "POST",
      credentials: "include",
      body: JSON.stringify({ challengeToken, code }),
    }),

  setup2fa: () => request<{ secret: string; otpauthUrl: string }>("/auth/2fa/setup", { method: "POST" }),
  enable2fa: (code: string) =>
    request<void>("/auth/2fa/enable", { method: "POST", body: JSON.stringify({ code }) }),
  disable2fa: (password: string) =>
    request<void>("/auth/2fa/disable", { method: "POST", body: JSON.stringify({ password }) }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<void>("/auth/password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  logout: () => request<void>("/auth/logout", { method: "POST", credentials: "include" }),
  myPosts: () => request<Post[]>("/me/posts"),
  myProjects: () => request<Project[]>("/me/projects"),
  createProject: (project: Partial<Project>) =>
    request<Project>("/me/projects", { method: "POST", body: JSON.stringify(project) }),
  updateProject: (projectId: string, project: Partial<Project>) =>
    request<Project>(`/me/projects/${encodeURIComponent(projectId)}`, {
      method: "PUT",
      body: JSON.stringify(project),
    }),
  deleteProject: (projectId: string) =>
    request<void>(`/me/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" }),
  getOverview: () => request<any>("/me/overview"),
  myProfile: () => request<any>("/me/profile"),

  session: () => request<{ username: string; role: string; nickname?: string; avatar?: string }>("/auth/me"),
  updateMyProfile: (payload: Record<string, unknown>) =>
    request<any>("/me/profile", { method: "PUT", body: JSON.stringify(payload) }),
  myPreferences: () => request<Record<string, unknown>>("/me/preferences"),
  updateMyPreferences: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>("/me/preferences", { method: "PUT", body: JSON.stringify(payload) }),
  myComments: () => request<any[]>("/me/comments"),
  hideOwnerComment: (id: number) => request<void>(`/me/comments/${id}/hide`, { method: "POST" }),
  restoreOwnerComment: (id: number) => request<void>(`/me/comments/${id}/restore`, { method: "POST" }),
  adminComments: (status?: string) => request<any[]>(`/admin/comments${status ? `?status=${encodeURIComponent(status)}` : ""}`),
  adminHideComment: (id: number) => request<void>(`/admin/comments/${id}/hide`, { method: "POST" }),
  adminRestoreComment: (id: number) => request<void>(`/admin/comments/${id}/restore`, { method: "POST" }),
  adminDeleteComment: (id: number) => request<void>(`/admin/comments/${id}`, { method: "DELETE" }),
  adminRejectCommentAppeal: (id: number) => request<void>(`/admin/comments/${id}/reject-appeal`, { method: "POST" }),
  appealComment: (id: number, reason: string) =>
    request<void>(`/user/comments/${id}/appeal`, { method: "POST", body: JSON.stringify({ reason }) }),
  publicPosts: () => request<Post[]>("/public/posts"),

  setPostVisibility: (slug: string, visibility: string) =>
    request<Post>(`/me/posts/${encodeURIComponent(slug)}/visibility`, {
      method: "PATCH",
      body: JSON.stringify({ visibility }),
    }),

  setProjectVisibility: (projectId: string, visibility: string) =>
    request<Project>(`/me/projects/${encodeURIComponent(projectId)}/visibility`, {
      method: "PATCH",
      body: JSON.stringify({ visibility }),
    }),

  getCategories: () => request<Category[]>("/me/categories"),
  createCategory: (category: Partial<Category>) =>
    request<Category>("/admin/categories", { method: "POST", body: JSON.stringify(category) }),
  updateCategory: (id: number, category: Partial<Category>) =>
    request<Category>(`/admin/categories/${id}`, { method: "PUT", body: JSON.stringify(category) }),
  deleteCategory: (id: number) =>
    request<void>(`/admin/categories/${id}`, { method: "DELETE" }),

  getTags: () => request<Tag[]>("/me/tags"),
  getPendingTags: () => request<Tag[]>("/admin/tags/pending"),
  createTag: (name: string) =>
    request<Tag>("/admin/tags", { method: "POST", body: JSON.stringify({ name }) }),
  approveTag: (id: number) =>
    request<Tag>(`/admin/tags/${id}/approve`, { method: "POST" }),
  rejectTag: (id: number, note: string) =>
    request<Tag>(`/admin/tags/${id}/reject?note=${encodeURIComponent(note)}`, { method: "POST" }),
  recommendTags: (categoryId?: number) =>
    request<string[]>(`/me/tags/recommend${categoryId ? `?categoryId=${categoryId}` : ""}`),

  myMoments: () => request<Moment[]>("/me/moments"),
  createMoment: (moment: Partial<Moment>) =>
    request<Moment>("/me/moments", { method: "POST", body: JSON.stringify(moment) }),
  updateMoment: (slug: string, moment: Partial<Moment>) =>
    request<Moment>(`/me/moments/${encodeURIComponent(slug)}`, { method: "PUT", body: JSON.stringify(moment) }),
  deleteMoment: (slug: string) =>
    request<void>(`/me/moments/${encodeURIComponent(slug)}`, { method: "DELETE" }),
  getPrivateMoments: (reason: string) =>
    request<Moment[]>(`/admin/moments/private?reason=${encodeURIComponent(reason)}`),
  getAllTags: () => request<string[]>("/me/posts/all_tags"),
  getMyPostBySlug: (slug: string) => request<Post>(`/me/posts/${encodeURIComponent(slug)}`),

  createPost: (post: Partial<Post>) =>
    request<Post>("/me/posts", { method: "POST", body: JSON.stringify(post) }),

  updatePost: (slug: string, post: Partial<Post>) =>
    request<Post>(`/me/posts/${encodeURIComponent(slug)}`, { method: "PUT", body: JSON.stringify(post) }),

  uploadPost: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<Post>("/me/posts/upload", { method: "POST", body: form });
  },

  uploadImage: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<string>("/me/images", { method: "POST", body: form });
  },

  uploadBackground: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<string>("/me/backgrounds", { method: "POST", body: form });
  },

  repairPost: (slug: string) =>
    request<Post>(`/admin/posts/${encodeURIComponent(slug)}/repair`, { method: "POST" }),

  deletePost: (slug: string) =>
    request<void>(`/me/posts/${encodeURIComponent(slug)}`, { method: "DELETE" }),

  getAllConfigs: () => request<SiteConfigItem[]>("/admin/config"),

  getConfigGroup: <T = any>(group: string) => request<T>(`/admin/config/group/${group}`),

  sensitiveAccessRequests: () => request<any[]>("/admin/sensitive-access"),
  requestSensitiveAccess: (resourceType: string, reason: string) =>
    request<any>("/admin/sensitive-access", {
      method: "POST",
      body: JSON.stringify({ resourceType, reason }),
    }),
  approveSensitiveAccess: (id: number) =>
    request<any>(`/admin/sensitive-access/${id}/approve`, { method: "POST" }),
  rejectSensitiveAccess: (id: number) =>
    request<any>(`/admin/sensitive-access/${id}/reject`, { method: "POST" }),

  updateConfig: (key: string, configValue: string, description = "") =>
    request<SiteConfigItem>(`/admin/config/${encodeURIComponent(key)}`, {
      method: "PUT",
      body: JSON.stringify({ configKey: key, configValue, description }),
    }),

  // ===== 图片墙 =====
  myAlbums: () => request<GalleryAlbum[]>("/user/albums"),

  createAlbum: (payload: any) =>
    request<GalleryAlbum>("/user/albums", { method: "POST", body: JSON.stringify(payload) }),

  updateAlbum: (albumId: string, payload: any) =>
    request<GalleryAlbum>(`/user/albums/${encodeURIComponent(albumId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteAlbum: (albumId: string) =>
    request<void>(`/user/albums/${encodeURIComponent(albumId)}`, { method: "DELETE" }),

  presignPhotos: (albumId: string, files: Array<{ name: string; type: string; size: number }>) =>
    request<PresignResult[]>(`/user/albums/${encodeURIComponent(albumId)}/photos/presign`, {
      method: "POST",
      body: JSON.stringify(files),
    }),

  confirmPhotos: (albumId: string, photos: any[]) =>
    request<GalleryPhoto[]>(`/user/albums/${encodeURIComponent(albumId)}/photos/confirm`, {
      method: "POST",
      body: JSON.stringify({ photos }),
    }),

  reorderPhotos: (albumId: string, items: Array<{ photoId: number; weight: number }>) =>
    request<void>(`/user/albums/${encodeURIComponent(albumId)}/photos/order`, {
      method: "PATCH",
      body: JSON.stringify({ items }),
    }),

  deletePhoto: (id: number) => request<void>(`/user/photos/${id}`, { method: "DELETE" }),

  adminReports: () => request<any[]>("/admin/reports"),
  adminDanmaku: () => request<any[]>("/admin/danmaku"),
  deleteDanmaku: (id: number) => request<void>(`/admin/danmaku/${id}`, { method: "DELETE" }),
  requestAccess: (albumId: string, reason: string) =>
    request<any>(`/admin/albums/${encodeURIComponent(albumId)}/access-requests`, { method: "POST", body: JSON.stringify({ reason }) }),
  accessRequests: () => request<any[]>("/admin/access-requests"),
  approveAccess: (id: number) => request<any>(`/admin/access-requests/${id}/approve`, { method: "POST" }),
  rejectAccess: (id: number) => request<void>(`/admin/access-requests/${id}/reject`, { method: "POST" }),
  accessGrants: () => request<any[]>("/admin/access-grants"),
  auditLogs: () => request<any[]>("/admin/audit"),
  ownerAccessLogs: (albumId: string) => request<any[]>(`/user/albums/${encodeURIComponent(albumId)}/access-logs`),
  banUser: (id: number, reason: string) =>
    request<void>(`/admin/users/${id}/ban?reason=${encodeURIComponent(reason)}`, { method: "POST" }),
  unbanUser: (id: number) => request<void>(`/admin/users/${id}/unban`, { method: "POST" }),
  deleteReports: (ids: number[]) =>
    request<void>(`/admin/reports?ids=${ids.join(",")}`, { method: "DELETE" }),
  adminAppeals: () => request<any[]>("/admin/appeals"),
  handleAppeal: (id: number, action: string) =>
    request<void>(`/admin/appeals/${id}/handle?action=${encodeURIComponent(action)}`, { method: "POST" }),
  reopenAppeal: (id: number) => request<void>(`/admin/appeals/${id}/reopen?note=管理组复核`, { method: "POST" }),
  ipBans: () => request<any[]>("/admin/ip-bans"),
  serverIpBans: () => request<Array<{ jail: string; ip: string; source: string }>>("/admin/ip-bans/server"),
  unbanServerIp: (jail: string, ip: string) =>
    request<void>(`/admin/ip-bans/server?jail=${encodeURIComponent(jail)}&ip=${encodeURIComponent(ip)}`, { method: "DELETE" }),
  banIp: (ip: string, reason: string) =>
    request<any>(`/admin/ip-bans?ip=${encodeURIComponent(ip)}&reason=${encodeURIComponent(reason)}`, { method: "POST" }),
  unbanIp: (id: number) => request<void>(`/admin/ip-bans/${id}`, { method: "DELETE" }),
  exportReports: async (ids: number[]) => {
    const res = await fetch(`/api/admin/reports/export?ids=${ids.join(",")}`, {
      credentials: "include",
    });
    if (!res.ok) throw new Error(`导出失败 (${res.status})`);
    return res.blob();
  },
  resolveReport: (id: number, action: string) =>
    request<void>(`/admin/reports/${id}/resolve?action=${encodeURIComponent(action)}`, { method: "POST" }),

  adminArticles: () => request<any[]>("/me/articles"),
  adminArticle: (id: number) => request<any>(`/me/articles/${id}`),
  createArticle: (payload: any) => request<any>("/me/articles", { method: "POST", body: JSON.stringify(payload) }),
  importArticleFromArchive: (archiveId: number) =>
    request<any>(`/admin/articles/import/archive/${archiveId}`, { method: "POST" }),
  updateArticle: (id: number, payload: any) =>
    request<any>(`/me/articles/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteArticle: (id: number) => request<void>(`/me/articles/${id}`, { method: "DELETE" }),
  submitArticle: (id: number) => request<any>(`/me/articles/${id}/submit`, { method: "POST" }),
  withdrawArticle: (id: number) => request<any>(`/me/articles/${id}/withdraw`, { method: "POST" }),
  approveArticle: (id: number) => request<any>(`/admin/articles/${id}/approve`, { method: "POST" }),
  rejectArticle: (id: number, reason: string) =>
    request<any>(`/admin/articles/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }),
  uploadArticleImage: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<string>("/me/articles/images", { method: "POST", body: form });
  },

  adminSuggestions: (status?: string) =>    request<any[]>(`/admin/suggestions${status ? `?status=${encodeURIComponent(status)}` : ""}`),
  adminSuggestion: (id: number) => request<any>(`/admin/suggestions/${id}`),
  reviewSuggestion: (id: number, payload: any) =>
    request<any>(`/admin/suggestions/${id}/review`, { method: "POST", body: JSON.stringify(payload) }),
  adminSuggestionImage: async (id: number) => {
    const response = await fetch(`/api/admin/suggestions/images/${id}`, {
      credentials: "include",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return URL.createObjectURL(await response.blob());
  },

  adminMusicPlaylists: () => request<any[]>("/admin/music/playlists"),  adminMusicApplications: () => request<any[]>("/admin/music/applications"),
  createMusicPlaylist: (payload: any) =>
    request<any>("/admin/music/playlists", { method: "POST", body: JSON.stringify(payload) }),
  importMusicPlaylist: (externalPlaylistId: string) =>
    request<any>(`/admin/music/playlists/import?externalPlaylistId=${encodeURIComponent(externalPlaylistId)}`, { method: "POST" }),
  upsertMusicTrack: (payload: any) =>
    request<any>("/admin/music/tracks", { method: "POST", body: JSON.stringify(payload) }),
  reviewMusicApplication: (id: number, approve: boolean, note = "") =>
    request<any>(`/admin/music/applications/${id}/review?approve=${approve}&note=${encodeURIComponent(note)}`, { method: "POST" }),
  setMusicPlaylistStatus: (id: number, status: string) =>
    request<any>(`/admin/music/playlists/${id}/status?status=${encodeURIComponent(status)}`, { method: "POST" }),
  setMusicPlaylistTracks: (id: number, trackIds: number[]) =>
    request<any>(`/admin/music/playlists/${id}/tracks`, { method: "PUT", body: JSON.stringify({ trackIds }) }),
  deleteComment: (id: number) => request<void>(`/admin/comments/${id}`, { method: "DELETE" }),
  hideComment: (id: number) => request<void>(`/admin/comments/${id}/hide`, { method: "POST" }),
  restoreComment: (id: number) => request<void>(`/admin/comments/${id}/restore`, { method: "POST" }),
};

export async function uploadToOss(url: string, file: File, onProgress?: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`OSS HTTP ${xhr.status}`)));
    xhr.onerror = () => reject(new Error("OSS 上传网络错误"));
    xhr.send(file);
  });
}
