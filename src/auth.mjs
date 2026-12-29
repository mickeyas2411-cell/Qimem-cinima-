import { betterAuth } from 'better-auth';
export function authFor(env) {
  return betterAuth({
    appName:'QIMEM CINEMA',
    baseURL:env.APP_ORIGIN,
    secret:env.AUTH_SECRET,
    database:env.DB,
    emailAndPassword:{enabled:true,minPasswordLength:12,maxPasswordLength:128,requireEmailVerification:false},
    session:{expiresIn:60*60*24*7,updateAge:60*60*24,cookieCache:{enabled:false}},
    rateLimit:{enabled:true,storage:'database',window:60,max:20},
    advanced:{useSecureCookies:true,ipAddress:{ipAddressHeaders:['cf-connecting-ip']}},
    trustedOrigins:[env.APP_ORIGIN]
  });
}
