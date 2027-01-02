import {z} from 'zod'
import {config} from 'dotenv'
config()

export const envSchema = z.object({
      PORT: z.string().min(3) ,
     DATABASE_URL: z.string().min(6),
     JWT_ACCESS_TOKEN_SECRET_KEY: z.string().min(5),
     JWT_REFRESH_TOKEN_SECRET_KEY: z.string().min(5),
     GOOGLE_CLIENT_ID: z.string().min(5),
     GOOGLE_CLIENT_SECRET: z.string().min(5),
     callbackURL: z.string().min(5),
     FRONTEND_URL: z.string().min(5),
     NODE_ENV: z.string().min(5),
     JWT_EMAIL_VERIFICATION_SECRET_KEY: z.string().min(5),
     CLOUD_NAME: z.string().min(6),
     CLOUD_API_KEY: z.string().min(10),
     CLOUD_API_SECRET: z.string().min(10),
     CHAPA_SECRET_KEY: z.string().min(10),
     CHAPA_WEBHOOK_SECRET: z.string().min(32),

})

export const validate = (config:Record<string, unknown>)=>{
      return envSchema.parse(config)
}

export const env = envSchema.parse(process.env)
export type envConfig = z.infer<typeof envSchema>
