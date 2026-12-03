export function createContentController(content) {
  return {
    async profile(_req, res) {
      const data = await content.getProfile();
      if (!data) {
        return res.status(404).json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profile unavailable.' } });
      }
      res.json({ data });
    },
    async projects(_req, res) {
      res.json({ data: await content.getProjects() });
    },
    async skills(_req, res) {
      res.json({ data: await content.getSkills() });
    },
  };
}
