import { TENANT_BASE_DOMAIN } from './config';

const port = () => (window.location.port ? `:${window.location.port}` : '');

export const rootUrl = () => `${window.location.protocol}//${TENANT_BASE_DOMAIN}${port()}/`;
export const tenantLoginUrl = (slug) => `${window.location.protocol}//${slug}.${TENANT_BASE_DOMAIN}${port()}/login`;
export const workspaceHost = (slug) => `${slug}.${TENANT_BASE_DOMAIN}${port()}`;
