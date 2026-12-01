import ExpoModulesCore
import StoreKit

public final class AppleStoreEnvironmentModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AppleStoreEnvironment")

    AsyncFunction("getEnvironment") { () async -> String in
      guard #available(iOS 16.0, *) else {
        return "unknown"
      }

      do {
        switch try await AppTransaction.shared {
        case .verified(let transaction):
          if transaction.environment == .sandbox {
            return "sandbox"
          }
          if transaction.environment == .production {
            return "production"
          }
          return "unknown"
        case .unverified:
          return "unknown"
        }
      } catch {
        return "unknown"
      }
    }

    AsyncFunction("isSandbox") { () async -> Bool in
      guard #available(iOS 16.0, *) else {
        return false
      }

      do {
        switch try await AppTransaction.shared {
        case .verified(let transaction):
          return transaction.environment == .sandbox
        case .unverified:
          return false
        }
      } catch {
        return false
      }
    }
  }
}
