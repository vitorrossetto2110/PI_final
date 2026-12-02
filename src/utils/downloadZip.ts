export async function downloadProjectZip(): Promise<{ ok: boolean; error?: string }> {
  const endpoints = ['/api/project-zip', '/thermohouse-dashboard.zip'];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          Accept: 'application/zip, application/octet-stream',
        },
      });

      if (!response.ok) continue;

      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      // Verifica assinatura mágica "PK" (0x50 0x4B) para garantir que é um ZIP válido e não HTML
      if (bytes.length < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        continue;
      }

      const blob = new Blob([buffer], { type: 'application/zip' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'thermohouse-dashboard.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

      return { ok: true };
    } catch {
      // Tenta próximo endpoint
    }
  }

  return {
    ok: false,
    error: 'Não foi possível validar o arquivo ZIP para download.',
  };
}
