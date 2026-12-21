import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Falta el token' });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, gimnasio_id, rol }
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido o vencido' });
  }
}

export function requireRol(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tienes permiso para esto' });
    }
    next();
  };
}
