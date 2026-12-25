// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title GamePassportRegistry
 * @notice Minimal on-chain registry for Primus zkTLS Game Asset Passport proof hashes.
 *         Compatible with BNB Chain Testnet (chainId 97 / 0x61) and Base Sepolia (chainId 84532 / 0x14a34).
 *         Stores only the cryptographic proofHash and non-PII claim metadata — never login credentials
 *         or raw inventory data.
 */
contract GamePassportRegistry {
    struct PassportRecord {
        address owner;
        bytes32 proofHash;
        string providerId;
        string claimExpression;
        uint64 issuedAt;
        bool revoked;
    }

    mapping(bytes32 => PassportRecord) private _passports;
    mapping(address => bytes32[]) private _ownerPassports;

    event PassportAnchored(
        bytes32 indexed proofHash,
        address indexed owner,
        string providerId,
        string claimExpression,
        uint64 issuedAt
    );

    event PassportRevoked(bytes32 indexed proofHash, address indexed owner);

    error PassportAlreadyAnchored(bytes32 proofHash);
    error NotPassportOwner(bytes32 proofHash, address caller);
    error PassportNotFound(bytes32 proofHash);

    /**
     * @notice Record a verified Primus zkTLS Game Asset Passport hash on-chain.
     */
    function registerPassport(
        bytes32 proofHash,
        string calldata providerId,
        string calldata claimExpression
    ) external {
        if (_passports[proofHash].issuedAt != 0) {
            revert PassportAlreadyAnchored(proofHash);
        }

        uint64 ts = uint64(block.timestamp);
        _passports[proofHash] = PassportRecord({
            owner: msg.sender,
            proofHash: proofHash,
            providerId: providerId,
            claimExpression: claimExpression,
            issuedAt: ts,
            revoked: false
        });

        _ownerPassports[msg.sender].push(proofHash);
        emit PassportAnchored(proofHash, msg.sender, providerId, claimExpression, ts);
    }

    /**
     * @notice Allow the issuing wallet to mark a previously anchored proof as revoked.
     */
    function revokePassport(bytes32 proofHash) external {
        PassportRecord storage rec = _passports[proofHash];
        if (rec.issuedAt == 0) revert PassportNotFound(proofHash);
        if (rec.owner != msg.sender) revert NotPassportOwner(proofHash, msg.sender);

        rec.revoked = true;
        emit PassportRevoked(proofHash, msg.sender);
    }

    /**
     * @notice Check whether a proof hash is anchored and active.
     */
    function isProofValid(bytes32 proofHash) external view returns (bool) {
        PassportRecord storage rec = _passports[proofHash];
        return rec.issuedAt != 0 && !rec.revoked;
    }

    function getPassport(bytes32 proofHash) external view returns (PassportRecord memory) {
        return _passports[proofHash];
    }

    function getPassportsByOwner(address owner) external view returns (bytes32[] memory) {
        return _ownerPassports[owner];
    }
}
